import "server-only";

import type { createClient } from "@/lib/supabase/server";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

import { searchOrExpression, TASK_PAGE_SIZE, type TaskFilters, type TaskScope, type TaskSort } from "./filters";
import type {
  TaskActivity,
  TaskActivityAction,
  TaskCardData,
  TaskDetail,
  TaskDetailPayload,
  TaskMemberOption,
  TaskQuickCounts,
} from "./types";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

/** Map database rows to the client card shape, resolving member names. */
export function toCardData(rows: RawTaskRow[], nameById: Map<string, string>, unknownLabel: string): TaskCardData[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assigneeId: row.assignee_id,
    assigneeName: row.assignee_id ? (nameById.get(row.assignee_id) ?? unknownLabel) : null,
    dueDate: row.due_date,
    createdById: row.created_by,
    createdByName: nameById.get(row.created_by) ?? unknownLabel,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

/** Shape of one board column query: rows + total matching count + error flag. */
export type ColumnQueryResult = { tasks: RawTaskRow[]; count: number; error: boolean };

export type RawTaskRow = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  due_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

type MemberRow = {
  user_id: string;
  display_name: string;
  role: "owner" | "member";
  joined_at: string;
  email: string | null;
};

const TASK_SELECT = "id, title, description, status, priority, assignee_id, due_date, created_by, created_at, updated_at";

type FilterContext = { userId: string; scope: TaskScope; today: string };

function rawTaskQuery(supabase: ServerSupabase, workspaceId: string) {
  return supabase
    .from("tasks")
    .select(TASK_SELECT, { count: "exact" })
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null);
}

type TaskQuery = ReturnType<typeof rawTaskQuery>;

/** Apply VIEW-03/04 filters. PostgREST ANDs separate `.or()` groups together (verified against dev). */
function applyTaskFilters(input: TaskQuery, filters: TaskFilters, ctx: FilterContext): TaskQuery {
  let query = input;

  // Scope: My tasks = active tasks created by me OR assigned to me (VIEW-04).
  if (ctx.scope === "mine") {
    query = query.or(`created_by.eq.${ctx.userId},assignee_id.eq.${ctx.userId}`);
  }

  if (filters.quick === "assigned") query = query.eq("assignee_id", ctx.userId);
  if (filters.quick === "created") query = query.eq("created_by", ctx.userId);
  if (filters.quick === "overdue") query = query.lt("due_date", ctx.today).neq("status", "done");
  if (filters.quick === "today") query = query.eq("due_date", ctx.today).neq("status", "done");

  if (filters.priority.length > 0) query = query.in("priority", filters.priority);
  if (filters.status.length > 0) query = query.in("status", filters.status);

  if (filters.assignee === "unassigned") query = query.is("assignee_id", null);
  else if (filters.assignee !== "anyone") query = query.eq("assignee_id", filters.assignee);

  if (filters.q) query = query.or(searchOrExpression(filters.q));

  return query;
}

/** VIEW-02 sorting. Ties fall back to created_at + id so pagination is deterministic. */
function applyListSort(input: TaskQuery, sort: TaskSort): TaskQuery {
  let query = input;
  if (sort === "priority") {
    query = query
      .order("priority", { ascending: false })
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
  } else if (sort === "updated") {
    query = query.order("updated_at", { ascending: false }).order("created_at", { ascending: false });
  } else if (sort === "created") {
    query = query.order("created_at", { ascending: false });
  } else {
    query = query
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });
  }
  return query.order("id", { ascending: true });
}

export async function fetchMembers(
  supabase: ServerSupabase,
  workspaceId: string,
): Promise<{ members: TaskMemberOption[]; nameById: Map<string, string> }> {
  const { data } = await supabase.rpc("get_workspace_members", { p_workspace_id: workspaceId });
  const members = ((data ?? []) as MemberRow[]).map((row) => ({
    userId: row.user_id,
    displayName: row.display_name,
  }));
  return { members, nameById: new Map(members.map((member) => [member.userId, member.displayName])) };
}

/** Chip counts across all active tasks of the workspace + total active (VIEW-04). */
export async function fetchQuickCounts(
  supabase: ServerSupabase,
  workspaceId: string,
  userId: string,
  today: string,
): Promise<{ counts: TaskQuickCounts; error: boolean }> {
  const head = () =>
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null);

  const [assigned, created, overdue, dueToday, total] = await Promise.all([
    head().eq("assignee_id", userId),
    head().eq("created_by", userId),
    head().lt("due_date", today).neq("status", "done"),
    head().eq("due_date", today).neq("status", "done"),
    head(),
  ]);

  const error = Boolean(assigned.error || created.error || overdue.error || dueToday.error || total.error);
  return {
    counts: {
      assigned: assigned.count ?? 0,
      created: created.count ?? 0,
      overdue: overdue.count ?? 0,
      today: dueToday.count ?? 0,
      totalActive: total.count ?? 0,
    },
    error,
  };
}

export type BoardQueryResult = {
  columns: Record<TaskStatus, ColumnQueryResult>;
  counts: TaskQuickCounts;
  error: boolean;
};

export async function fetchBoardData(
  supabase: ServerSupabase,
  params: { workspaceId: string; filters: TaskFilters; scope: TaskScope; userId: string; today: string },
): Promise<BoardQueryResult> {
  const { workspaceId, filters, scope, userId, today } = params;
  const limit = TASK_PAGE_SIZE * filters.page;
  const ctx: FilterContext = { userId, scope, today };

  async function fetchColumn(status: TaskStatus): Promise<ColumnQueryResult> {
    // Status filter excludes this column entirely; skip the round-trip.
    if (filters.status.length > 0 && !filters.status.includes(status)) {
      return { tasks: [], count: 0, error: false };
    }
    const query = applyTaskFilters(rawTaskQuery(supabase, workspaceId), filters, ctx)
      .eq("status", status)
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(limit);
    const res = await query;
    return { tasks: (res.data ?? []) as RawTaskRow[], count: res.count ?? 0, error: Boolean(res.error) };
  }

  const [todo, inProgress, done, quick] = await Promise.all([
    fetchColumn("todo"),
    fetchColumn("in_progress"),
    fetchColumn("done"),
    fetchQuickCounts(supabase, workspaceId, userId, today),
  ]);

  return {
    columns: { todo, in_progress: inProgress, done },
    counts: quick.counts,
    error: Boolean(todo.error || inProgress.error || done.error || quick.error),
  };
}

export type ListQueryResult = {
  rows: RawTaskRow[];
  count: number;
  counts: TaskQuickCounts;
  error: boolean;
};

export async function fetchListData(
  supabase: ServerSupabase,
  params: { workspaceId: string; filters: TaskFilters; scope: TaskScope; userId: string; today: string },
): Promise<ListQueryResult> {
  const { workspaceId, filters, scope, userId, today } = params;
  const limit = TASK_PAGE_SIZE * filters.page;
  const ctx: FilterContext = { userId, scope, today };

  const query = applyListSort(applyTaskFilters(rawTaskQuery(supabase, workspaceId), filters, ctx), filters.sort).limit(limit);
  const [listRes, quick] = await Promise.all([query, fetchQuickCounts(supabase, workspaceId, userId, today)]);

  return {
    rows: (listRes.data ?? []) as RawTaskRow[],
    count: listRes.count ?? 0,
    counts: quick.counts,
    error: Boolean(listRes.error) || quick.error,
  };
}

type DetailTaskRow = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  due_date: string | null;
  created_by: string;
  deleted_at: string | null;
};

type RpcActivityRow = {
  id: number | string;
  actor_id: string;
  actor_name: string;
  action: TaskActivityAction;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

/**
 * Load everything the task detail view needs for the signed-in viewer. RLS hides tasks in
 * another workspace (and trashed tasks for members), so a missing row simply returns null.
 */
export async function loadTaskDetail(
  supabase: ServerSupabase,
  params: { taskId: string; workspaceId: string; userId: string; role: "owner" | "member"; unknownLabel: string },
): Promise<TaskDetailPayload | null> {
  const { data: taskRow, error } = await supabase
    .from("tasks")
    .select("id, title, description, status, priority, assignee_id, due_date, created_by, deleted_at")
    .eq("id", params.taskId)
    .maybeSingle();
  if (error || !taskRow) return null;
  const raw = taskRow as DetailTaskRow;

  const [memberRes, activityRes] = await Promise.all([
    supabase.rpc("get_workspace_members", { p_workspace_id: params.workspaceId }),
    supabase.rpc("list_task_activities", { p_task_id: raw.id, p_limit: 30 }),
  ]);

  const members: TaskMemberOption[] = ((memberRes.data ?? []) as MemberRow[]).map((row) => ({
    userId: row.user_id,
    displayName: row.display_name,
  }));
  const nameById = new Map(members.map((member) => [member.userId, member.displayName]));

  const isOwner = params.role === "owner";
  const isCreator = raw.created_by === params.userId;
  const isAssignee = raw.assignee_id === params.userId;
  const deleted = raw.deleted_at !== null;

  const task: TaskDetail = {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    status: raw.status,
    priority: raw.priority,
    assigneeId: raw.assignee_id,
    dueDate: raw.due_date,
    createdByName: nameById.get(raw.created_by) ?? params.unknownLabel,
    deleted,
  };

  const activities: TaskActivity[] = ((activityRes.data ?? []) as RpcActivityRow[]).map((row) => ({
    id: Number(row.id),
    actorId: row.actor_id,
    actorName: row.actor_name,
    action: row.action,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
  }));

  return {
    task,
    members,
    activities,
    permissions: {
      canEdit: !deleted && (isOwner || isCreator || isAssignee),
      canSetAssignee: !deleted && (isOwner || isCreator),
      canDelete: !deleted && (isOwner || isCreator),
      isOwner,
    },
  };
}
