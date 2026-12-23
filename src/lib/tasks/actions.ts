"use server";

import { revalidatePath } from "next/cache";

import { getSessionContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { localeSchema } from "@/lib/validation/auth";
import {
  readTaskForm,
  taskFormErrorKey,
  taskFormSchema,
  taskIdSchema,
  taskStatusSchema,
} from "@/lib/validation/tasks";

import { mapTaskRpcError } from "./errors";
import type { TaskActionState } from "./form-state";
import { loadTaskDetail } from "./queries";
import type { TaskDetailPayload } from "./types";

function localeFrom(formData: FormData): "en" | "id" {
  const parsed = localeSchema.safeParse(formData.get("locale"));
  return parsed.success ? parsed.data : "en";
}

function revalidateTaskPages(locale: string, taskId?: string) {
  revalidatePath(`/${locale}/list`);
  revalidatePath(`/${locale}/board`);
  revalidatePath(`/${locale}/my`);
  revalidatePath(`/${locale}/trash`);
  if (taskId) revalidatePath(`/${locale}/tasks/${taskId}`);
}

type DetailResult = { ok: true; detail: TaskDetailPayload } | { ok: false; error: string };

type ExistingTask = {
  id: string;
  created_by: string;
  assignee_id: string | null;
  deleted_at: string | null;
};

/**
 * Any workspace member: create an active task. The RPC enforces membership, input rules and
 * that the assignee is an active member of the same workspace (docs/permissions.md).
 */
export async function createTaskAction(_prev: TaskActionState, formData: FormData): Promise<TaskActionState> {
  const locale = localeFrom(formData);

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace) return { error: "no_workspace" };

  const parsed = taskFormSchema.safeParse(readTaskForm(formData));
  if (!parsed.success) return { error: taskFormErrorKey(parsed.error.issues) };
  const values = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_task", {
    p_title: values.title,
    p_description: values.description,
    p_status: values.status,
    p_priority: values.priority,
    p_assignee_id: values.assigneeId,
    p_due_date: values.dueDate,
  });

  if (error || !data || typeof data !== "object") return { error: mapTaskRpcError(error?.message) };

  const taskId = String((data as { id?: unknown }).id ?? "");
  revalidateTaskPages(locale, taskId || undefined);
  return { ok: true, taskId };
}

/**
 * Owner, creator or assignee: update an active task. Only an owner or creator may change the
 * assignee, so the assignee key is omitted from the patch for everyone else (the RPC rejects
 * the whole call if an assignee sends it).
 */
export async function updateTaskAction(_prev: TaskActionState, formData: FormData): Promise<TaskActionState> {
  const locale = localeFrom(formData);

  const parsedId = taskIdSchema.safeParse(String(formData.get("taskId") ?? ""));
  if (!parsedId.success) return { error: "not_found" };
  const taskId = parsedId.data;

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace) return { error: "no_workspace" };

  const parsed = taskFormSchema.safeParse(readTaskForm(formData));
  if (!parsed.success) return { error: taskFormErrorKey(parsed.error.issues) };
  const values = parsed.data;

  const supabase = await createClient();
  // RLS: members only see active tasks; owners also see trashed ones (which cannot be edited).
  const { data: existingRow } = await supabase
    .from("tasks")
    .select("id, created_by, assignee_id, deleted_at")
    .eq("id", taskId)
    .maybeSingle();
  const existing = existingRow as ExistingTask | null;
  if (!existing) return { error: "not_found" };
  if (existing.deleted_at !== null) return { error: "task_not_active" };

  const isOwner = ctx.workspace.role === "owner";
  const isCreator = existing.created_by === ctx.user.id;
  const isAssignee = existing.assignee_id === ctx.user.id;
  if (!isOwner && !isCreator && !isAssignee) return { error: "forbidden" };

  const patch: Record<string, unknown> = {
    title: values.title,
    description: values.description,
    status: values.status,
    priority: values.priority,
    due_date: values.dueDate,
  };
  if (isOwner || isCreator) patch.assignee_id = values.assigneeId;

  const { data, error } = await supabase.rpc("update_task", { p_task_id: taskId, p_patch: patch });
  if (error || !data) return { error: mapTaskRpcError(error?.message) };

  revalidateTaskPages(locale, taskId);
  return { ok: true, taskId };
}

/** Owner or creator: soft delete an active task to Trash. Assignees are rejected by the RPC. */
export async function deleteTaskAction(_prev: TaskActionState, formData: FormData): Promise<TaskActionState> {
  const locale = localeFrom(formData);

  const parsedId = taskIdSchema.safeParse(String(formData.get("taskId") ?? ""));
  if (!parsedId.success) return { error: "not_found" };
  const taskId = parsedId.data;

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace) return { error: "no_workspace" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_task", { p_task_id: taskId });
  if (error) return { error: mapTaskRpcError(error.message) };

  revalidateTaskPages(locale, taskId);
  return { ok: true, taskId };
}

/** Owner-only: restore a trashed task back to the board (RPC restore_task). */
export async function restoreTaskAction(_prev: TaskActionState, formData: FormData): Promise<TaskActionState> {
  const locale = localeFrom(formData);

  const parsedId = taskIdSchema.safeParse(String(formData.get("taskId") ?? ""));
  if (!parsedId.success) return { error: "not_found" };
  const taskId = parsedId.data;

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace) return { error: "no_workspace" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("restore_task", { p_task_id: taskId });
  if (error || !data) return { error: mapTaskRpcError(error?.message) };

  revalidateTaskPages(locale, taskId);
  return { ok: true, taskId };
}

/** Owner-only: permanently delete a trashed task and its activity history (RPC permanently_delete_task). */
export async function permanentlyDeleteTaskAction(_prev: TaskActionState, formData: FormData): Promise<TaskActionState> {
  const locale = localeFrom(formData);

  const parsedId = taskIdSchema.safeParse(String(formData.get("taskId") ?? ""));
  if (!parsedId.success) return { error: "not_found" };
  const taskId = parsedId.data;

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace) return { error: "no_workspace" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("permanently_delete_task", { p_task_id: taskId });
  if (error) return { error: mapTaskRpcError(error.message) };

  revalidateTaskPages(locale, taskId);
  return { ok: true, taskId };
}

/**
 * Board drag & drop / status picker: change only the status of a task. The RPC still checks
 * that the caller is the owner, creator or assignee and logs status_changed.
 */
export async function moveTaskAction(_prev: TaskActionState, formData: FormData): Promise<TaskActionState> {
  const locale = localeFrom(formData);

  const parsedId = taskIdSchema.safeParse(String(formData.get("taskId") ?? ""));
  if (!parsedId.success) return { error: "not_found" };
  const parsedStatus = taskStatusSchema.safeParse(String(formData.get("status") ?? ""));
  if (!parsedStatus.success) return { error: "invalid_input" };

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace) return { error: "no_workspace" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("update_task", {
    p_task_id: parsedId.data,
    p_patch: { status: parsedStatus.data },
  });
  if (error || !data) return { error: mapTaskRpcError(error?.message) };

  revalidateTaskPages(locale, parsedId.data);
  return { ok: true, taskId: parsedId.data };
}

/**
 * Task drawer/sheet loader: returns the same payload as the /tasks/[id] page for the signed-in
 * viewer. RLS + loadTaskDetail hide tasks the viewer may not see (NOT_FOUND).
 */
export async function getTaskDetailAction(taskId: string, unknownLabel: string): Promise<DetailResult> {
  const parsedId = taskIdSchema.safeParse(taskId);
  if (!parsedId.success) return { ok: false, error: "not_found" };

  const ctx = await getSessionContext();
  if (!ctx) return { ok: false, error: "session_expired" };
  if (!ctx.workspace) return { ok: false, error: "no_workspace" };

  try {
    const supabase = await createClient();
    const detail = await loadTaskDetail(supabase, {
      taskId: parsedId.data,
      workspaceId: ctx.workspace.id,
      userId: ctx.user.id,
      role: ctx.workspace.role,
      unknownLabel,
    });
    if (!detail) return { ok: false, error: "not_found" };
    return { ok: true, detail };
  } catch {
    return { ok: false, error: "generic" };
  }
}
