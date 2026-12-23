"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  CalendarDays,
  Eye,
  Lock,
  PencilLine,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { FormError, FormSuccess } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { formatDate, formatDateTime, formatList } from "@/lib/format";
import { deleteTaskAction, updateTaskAction } from "@/lib/tasks/actions";
import type {
  TaskActivity,
  TaskActivityAction,
  TaskDetail,
  TaskMemberOption,
  TaskPermissions,
} from "@/lib/tasks/types";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

import { Avatar, PriorityBadge, StatusBadge } from "./task-badges";
import { TaskField, TaskInput, TaskSelect, TaskTextarea, TASK_CONTROL } from "./task-fields";
import { ModalCloseButton, TaskModal } from "./task-modal";

type Props = {
  locale: "en" | "id";
  workspaceName: string;
  task: TaskDetail;
  members: TaskMemberOption[];
  activities: TaskActivity[];
  permissions: TaskPermissions;
  /** Drawer/sheet mode (opened from the board/list) instead of the standalone /tasks/[id] page. */
  embedded?: boolean;
  onClose?: () => void;
  /** Reload the detail after a save (drawer mode); page mode uses router.refresh(). */
  onReload?: () => Promise<void> | void;
  /** Called after a successful delete in drawer mode. */
  onDeleted?: () => void;
};

type ActivityMetadata = {
  changes?: Record<string, { from?: unknown; to?: unknown }>;
  description?: { changed?: unknown };
  from?: unknown;
  to?: unknown;
  from_user_id?: unknown;
  to_user_id?: unknown;
};

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

function isStatus(value: unknown): value is TaskStatus {
  return value === "todo" || value === "in_progress" || value === "done";
}

function isPriority(value: unknown): value is TaskPriority {
  return value === "low" || value === "medium" || value === "high";
}

const ACTIVITY_STYLE: Record<TaskActivityAction, { icon: typeof Plus; tone: string }> = {
  task_created: { icon: Plus, tone: "bg-green-100 text-green-700" },
  task_updated: { icon: PencilLine, tone: "bg-paper-150 text-ink-600" },
  status_changed: { icon: ArrowRightLeft, tone: "bg-cobalt-100 text-cobalt-700" },
  assignee_changed: { icon: UserRound, tone: "bg-accent-soft text-accent-text" },
  task_deleted: { icon: Trash2, tone: "bg-red-100 text-red-700" },
  task_restored: { icon: RotateCcw, tone: "bg-amber-100 text-amber-700" },
};

function ReadOnlyField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[13px] leading-[18px] font-medium text-ink-700">{label}</span>
      <div className="flex h-10 items-center gap-2 rounded-[10px] border border-paper-200 bg-paper-50 px-3 text-[14px] leading-5 text-ink-700">
        {children}
      </div>
    </div>
  );
}

export function TaskDetailClient({
  locale,
  workspaceName,
  task,
  members,
  activities,
  permissions,
  embedded = false,
  onClose,
  onReload,
  onDeleted,
}: Props) {
  const t = useTranslations("tasks");
  const te = useTranslations("tasks.errors");
  const router = useRouter();
  const { canEdit, canSetAssignee, canDelete, isOwner } = permissions;

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  // After router.refresh() the server sends the persisted task; reset the form to it during render
  // (React's "adjust state when a prop changes" pattern — no effect needed).
  const [syncedTask, setSyncedTask] = useState(task);
  if (syncedTask !== task) {
    setSyncedTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assigneeId ?? "");
    setDueDate(task.dueDate ?? "");
  }

  const memberNames = new Map(members.map((member) => [member.userId, member.displayName]));
  const assigneeName = task.assigneeId
    ? (memberNames.get(task.assigneeId) ?? t("activity.unknownMember"))
    : null;

  const isDirty =
    title !== task.title ||
    description !== task.description ||
    status !== task.status ||
    priority !== task.priority ||
    dueDate !== (task.dueDate ?? "") ||
    (canSetAssignee && assigneeId !== (task.assigneeId ?? ""));

  const dueFormat: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" };

  function discard() {
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assigneeId ?? "");
    setDueDate(task.dueDate ?? "");
    setError(null);
    setNotice(null);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit || pending) return;
    setPending(true);
    setError(null);
    setNotice(null);

    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("taskId", task.id);
    formData.set("title", title);
    formData.set("description", description);
    formData.set("status", status);
    formData.set("priority", priority);
    formData.set("assigneeId", canSetAssignee ? assigneeId : (task.assigneeId ?? ""));
    formData.set("dueDate", dueDate);

    try {
      const result = await updateTaskAction({}, formData);
      if (result.error) {
        setError(result.error);
        // Lost access or the task moved to Trash/deleted meanwhile: resync the view.
        if (result.error === "not_found" || result.error === "forbidden" || result.error === "task_not_active") {
          if (onReload) await onReload();
          else router.refresh();
        }
        return;
      }
      setNotice(t("detail.noticeSaved"));
      if (onReload) await onReload();
      else router.refresh();
    } catch {
      setError("generic");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    setDeletePending(true);
    setDeleteError(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("taskId", task.id);
    try {
      const result = await deleteTaskAction({}, formData);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      setDeleteOpen(false);
      if (onDeleted) {
        onDeleted();
      } else {
        router.replace(`/${locale}/list?notice=trashed`);
        router.refresh();
      }
    } catch {
      setDeleteError("generic");
    } finally {
      setDeletePending(false);
    }
  }

  function memberName(id: unknown): string {
    if (typeof id !== "string") return t("activity.unknownMember");
    return memberNames.get(id) ?? t("activity.unknownMember");
  }

  function dueText(value: unknown): string {
    if (typeof value === "string" && value) return formatDate(value, locale, dueFormat);
    return t("detail.noDueDate");
  }

  function activityText(activity: TaskActivity): string {
    const meta = (activity.metadata ?? {}) as ActivityMetadata;
    switch (activity.action) {
      case "task_created":
        return t("activity.created");
      case "task_deleted":
        return t("activity.deleted");
      case "task_restored":
        return t("activity.restored");
      case "status_changed": {
        const from = isStatus(meta.from) ? t(`status.${meta.from}`) : String(meta.from ?? "");
        const to = isStatus(meta.to) ? t(`status.${meta.to}`) : String(meta.to ?? "");
        return t("activity.statusChanged", { from, to });
      }
      case "assignee_changed": {
        const fromId = meta.from_user_id ?? null;
        const toId = meta.to_user_id ?? null;
        if (!fromId && toId) return t("activity.assigned", { to: memberName(toId) });
        if (fromId && !toId) return t("activity.unassignedMember", { from: memberName(fromId) });
        return t("activity.reassigned", { from: memberName(fromId), to: memberName(toId) });
      }
      case "task_updated": {
        const phrases: string[] = [];
        const changes = meta.changes ?? {};
        if (changes.title) {
          phrases.push(
            t("activity.changeTitle", {
              from: String(changes.title.from ?? ""),
              to: String(changes.title.to ?? ""),
            }),
          );
        }
        if (changes.priority) {
          const from = isPriority(changes.priority.from)
            ? t(`priority.${changes.priority.from}`)
            : String(changes.priority.from ?? "");
          const to = isPriority(changes.priority.to)
            ? t(`priority.${changes.priority.to}`)
            : String(changes.priority.to ?? "");
          phrases.push(t("activity.changePriority", { from, to }));
        }
        if (changes.due_date) {
          const hadFrom = typeof changes.due_date.from === "string" && changes.due_date.from.length > 0;
          const hasTo = typeof changes.due_date.to === "string" && changes.due_date.to.length > 0;
          if (hadFrom && hasTo) {
            phrases.push(
              t("activity.changeDueMoved", {
                from: dueText(changes.due_date.from),
                to: dueText(changes.due_date.to),
              }),
            );
          } else if (hasTo) {
            phrases.push(t("activity.changeDueSet", { to: dueText(changes.due_date.to) }));
          } else if (hadFrom) {
            phrases.push(t("activity.changeDueCleared", { from: dueText(changes.due_date.from) }));
          }
        }
        if (meta.description && meta.description.changed === true) {
          phrases.push(t("activity.changeDescription"));
        }
        if (phrases.length === 0) return "";
        return t("activity.updated", { changes: formatList(phrases, locale) });
      }
      default:
        return "";
    }
  }

  return (
    <div className={embedded ? "px-4 pt-4 pb-8 md:px-6 md:pt-5 md:pb-10" : "px-4 pt-6 pb-10 md:px-6 md:pt-5 xl:px-8 xl:pt-6"}>
      <div className="mx-auto max-w-[860px]">
        {embedded ? (
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              title={t("close")}
              className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] border border-line bg-white text-ink-600 hover:bg-paper-200 hover:text-ink-900"
            >
              <X aria-hidden className="size-[18px]" strokeWidth={1.9} />
            </button>
          </div>
        ) : (
          <Link
            href="/list"
            className="tf-focusable inline-flex items-center gap-1.5 rounded-md text-[13px] leading-5 font-semibold text-ink-600 no-underline hover:text-ink-900"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
            {t("detail.backToList")}
          </Link>
        )}

        {task.deleted ? (
          <p
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--feedback-warning-soft)] px-3.5 py-3 text-[13px] leading-[19px] font-medium text-[var(--feedback-warning)]"
          >
            <Trash2 aria-hidden className="mt-px size-4 shrink-0" strokeWidth={2} />
            <span>{t("detail.trashedNote")}</span>
          </p>
        ) : null}

        <article className={cn("overflow-hidden rounded-2xl border border-line bg-white shadow-card", !embedded && "mt-4")}>
          <form onSubmit={handleSave} noValidate>
            <div className="p-4 md:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tf-kicker text-accent-text">{t("detail.detailKicker")}</span>
                <StatusBadge status={task.status} label={t(`status.${task.status}`)} />
              </div>

              <h1 className={cn("tf-display", canEdit ? "sr-only" : "mt-2 text-[26px] leading-[32px] tracking-[-0.018em] md:text-[32px] md:leading-[38px]")}>
                {task.title}
              </h1>

              {canEdit ? (
                <div className="mt-3">
                  <TaskField id="task-title" label={t("fields.title")}>
                    <input
                      id="task-title"
                      name="title"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      autoComplete="off"
                      className={cn(
                        TASK_CONTROL,
                        "tf-display h-auto py-2.5 text-[22px] leading-[30px] font-semibold tracking-[-0.015em] md:text-[26px] md:leading-[34px]",
                      )}
                    />
                  </TaskField>
                </div>
              ) : null}

              <p className="mt-2 text-[12.5px] leading-[18px] text-muted">
                {t("createdBy", { name: task.createdByName })}
              </p>

              {error ? (
                <div className="mt-4">
                  <FormError message={te(error, { workspace: workspaceName })} />
                </div>
              ) : null}
              {notice ? (
                <div className="mt-4">
                  <FormSuccess message={notice} />
                </div>
              ) : null}

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {canEdit ? (
                  <>
                    <TaskField id="task-status" label={t("fields.status")}>
                      <TaskSelect
                        id="task-status"
                        name="status"
                        value={status}
                        onChange={(event) => setStatus(event.target.value as TaskStatus)}
                      >
                        {STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {t(`status.${option}`)}
                          </option>
                        ))}
                      </TaskSelect>
                    </TaskField>

                    <TaskField id="task-priority" label={t("fields.priority")}>
                      <TaskSelect
                        id="task-priority"
                        name="priority"
                        value={priority}
                        onChange={(event) => setPriority(event.target.value as TaskPriority)}
                      >
                        {PRIORITIES.map((option) => (
                          <option key={option} value={option}>
                            {t(`priority.${option}`)}
                          </option>
                        ))}
                      </TaskSelect>
                    </TaskField>

                    <TaskField
                      id="task-assignee"
                      label={t("fields.assignee")}
                      hint={!canSetAssignee ? t("detail.assigneeLocked") : undefined}
                    >
                      {canSetAssignee ? (
                        <TaskSelect
                          id="task-assignee"
                          name="assigneeId"
                          value={assigneeId}
                          onChange={(event) => setAssigneeId(event.target.value)}
                        >
                          <option value="">{t("unassigned")}</option>
                          {members.map((member) => (
                            <option key={member.userId} value={member.userId}>
                              {member.displayName}
                            </option>
                          ))}
                        </TaskSelect>
                      ) : (
                        <div className="flex h-10 items-center gap-2 rounded-[10px] border border-paper-200 bg-paper-150 px-3 text-[14px] leading-5 text-ink-700">
                          {assigneeName ? (
                            <>
                              <Avatar name={assigneeName} />
                              <span className="truncate">{assigneeName}</span>
                            </>
                          ) : (
                            <span className="text-ink-600">{t("unassigned")}</span>
                          )}
                          <Lock aria-hidden className="ml-auto size-3.5 shrink-0 text-ink-500" strokeWidth={2} />
                        </div>
                      )}
                    </TaskField>

                    <TaskField
                      id="task-due"
                      label={t("fields.dueDate")}
                      trailing={
                        dueDate ? (
                          <button
                            type="button"
                            onClick={() => setDueDate("")}
                            className="tf-focusable cursor-pointer rounded text-[12px] leading-4 font-medium text-accent-text hover:underline"
                          >
                            {t("detail.clearDate")}
                          </button>
                        ) : undefined
                      }
                    >
                      <TaskInput
                        id="task-due"
                        name="dueDate"
                        type="date"
                        value={dueDate}
                        onChange={(event) => setDueDate(event.target.value)}
                      />
                    </TaskField>
                  </>
                ) : (
                  <>
                    <ReadOnlyField label={t("fields.status")}>
                      <StatusBadge status={task.status} label={t(`status.${task.status}`)} />
                    </ReadOnlyField>
                    <ReadOnlyField label={t("fields.priority")}>
                      <PriorityBadge priority={task.priority} label={t(`priority.${task.priority}`)} />
                    </ReadOnlyField>
                    <ReadOnlyField label={t("fields.assignee")}>
                      {assigneeName ? (
                        <>
                          <Avatar name={assigneeName} />
                          <span className="truncate">{assigneeName}</span>
                        </>
                      ) : (
                        <span className="text-muted">{t("unassigned")}</span>
                      )}
                    </ReadOnlyField>
                    <ReadOnlyField label={t("fields.dueDate")}>
                      {task.dueDate ? (
                        <>
                          <CalendarDays aria-hidden className="size-4 shrink-0 text-ink-500" strokeWidth={2} />
                          <span>{formatDate(task.dueDate, locale, dueFormat)}</span>
                        </>
                      ) : (
                        <span className="text-muted">{t("detail.noDueDate")}</span>
                      )}
                    </ReadOnlyField>
                  </>
                )}
              </div>

              <div className="mt-4">
                {canEdit ? (
                  <TaskField id="task-description" label={t("fields.description")} optional={t("optional")}>
                    <TaskTextarea
                      id="task-description"
                      name="description"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder={t("descriptionPlaceholder")}
                      rows={5}
                    />
                  </TaskField>
                ) : (
                  <div>
                    <div className="text-[13px] leading-[18px] font-medium text-ink-700">{t("fields.description")}</div>
                    {task.description.trim() ? (
                      <p className="mt-1.5 text-[14px] leading-[22px] whitespace-pre-wrap text-ink-700">
                        {task.description}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[14px] leading-[22px] text-muted italic">{t("detail.noDescription")}</p>
                    )}
                  </div>
                )}
              </div>

              <section className="mt-6 border-t border-paper-150 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-baseline gap-1.5 text-[14px] leading-5 font-semibold text-ink-900">
                    {t("activity.title")}
                    <span className="tf-kicker text-[10.5px]">{t("activity.count", { count: activities.length })}</span>
                  </h2>
                  <span className="tf-kicker text-[10.5px]">{t("activity.newestFirst")}</span>
                </div>

                {activities.length === 0 ? (
                  <p className="mt-3 text-[13px] leading-5 text-muted">{t("activity.empty")}</p>
                ) : (
                  <ol className="mt-3 flex flex-col">
                    {activities.map((activity, index) => {
                      const style = ACTIVITY_STYLE[activity.action] ?? ACTIVITY_STYLE.task_updated;
                      const Icon = style.icon;
                      const body = activityText(activity);
                      return (
                        <li key={activity.id} className="relative grid grid-cols-[26px_1fr] gap-2.5 pb-3 last:pb-0">
                          {index < activities.length - 1 ? (
                            <span
                              aria-hidden
                              className="absolute top-[27px] bottom-0 left-[12.5px] w-px bg-paper-300"
                            />
                          ) : null}
                          <span
                            aria-hidden
                            className={cn(
                              "relative grid size-[26px] place-items-center rounded-full",
                              style.tone,
                            )}
                          >
                            <Icon className="size-[13px]" strokeWidth={2.1} />
                          </span>
                          <div className="min-w-0">
                            {body ? (
                              <p className="text-[13px] leading-[19px] text-ink-700">
                                <b className="font-semibold text-ink-900">{activity.actorName}</b> {body}
                              </p>
                            ) : null}
                            <p className="mt-0.5 text-[11.5px] leading-4 text-muted">
                              {formatDateTime(activity.createdAt, locale)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {!canEdit && !task.deleted ? (
                <p className="mt-5 flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-50 px-3.5 py-3 text-[12.5px] leading-[18px] text-ink-600">
                  <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-500" strokeWidth={1.9} />
                  <span>{t("detail.readOnlyNote", { workspace: workspaceName })}</span>
                </p>
              ) : null}
            </div>

            {canEdit ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-paper-200 bg-white px-4 py-3.5 md:px-6">
                {canDelete ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteOpen(true);
                    }}
                    className="text-red-700 hover:border-red-100 hover:bg-red-100"
                  >
                    <Trash2 aria-hidden className="size-4" strokeWidth={2} />
                    {t("detail.moveToTrash")}
                  </Button>
                ) : (
                  <span className="text-[12.5px] leading-[18px] text-muted">
                    {t("createdBy", { name: task.createdByName })}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <Button type="button" variant="ghost" onClick={discard} disabled={pending || !isDirty}>
                    {t("detail.discard")}
                  </Button>
                  <Button type="submit" disabled={pending || !isDirty}>
                    <Save aria-hidden className="size-4" strokeWidth={2} />
                    {pending ? t("detail.saving") : t("detail.saveChanges")}
                  </Button>
                </div>
              </div>
            ) : null}
          </form>
        </article>
      </div>

      {deleteOpen ? (
        <TaskModal
          labelledBy="trash-task-title"
          role="alertdialog"
          onClose={() => {
            if (!deletePending) setDeleteOpen(false);
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-red-100 text-red-700">
              <AlertTriangle className="size-5" strokeWidth={1.9} />
            </span>
            <ModalCloseButton onClose={() => setDeleteOpen(false)} />
          </div>
          <p className="tf-kicker mt-3.5">{t("detail.deleteKicker")}</p>
          <h2 id="trash-task-title" className="tf-display mt-1.5 text-[24px] leading-[29px] tracking-[-0.015em]">
            {t("detail.deleteTitle")}
          </h2>
          <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">
            {isOwner
              ? t("detail.deleteBodyOwner", { title: task.title, workspace: workspaceName })
              : t("detail.deleteBodyMember", { title: task.title, workspace: workspaceName })}
          </p>
          {deleteError ? (
            <div className="mt-4">
              <FormError message={te(deleteError, { workspace: workspaceName })} />
            </div>
          ) : null}
          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)} disabled={deletePending}>
              {t("cancel")}
            </Button>
            <Button type="button" variant="danger" onClick={handleDelete} disabled={deletePending}>
              <Trash2 aria-hidden className="size-4" strokeWidth={2} />
              {deletePending ? t("detail.deleting") : t("detail.deleteConfirm")}
            </Button>
          </div>
        </TaskModal>
      ) : null}
    </div>
  );
}
