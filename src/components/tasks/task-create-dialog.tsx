"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Users } from "lucide-react";

import { FormError } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { createTaskAction } from "@/lib/tasks/actions";
import type { TaskMemberOption } from "@/lib/tasks/types";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

import { ModalCloseButton, TaskModal } from "./task-modal";
import { TaskField, TaskInput, TaskSelect, TaskTextarea } from "./task-fields";

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

/**
 * Full create dialog (title, description, status, priority, assignee, due date) and the compact
 * quick-add variant used from board columns / the mobile FAB (title, status, priority, assignee).
 */
export function TaskCreateDialog({
  locale,
  workspaceName,
  members,
  mode = "full",
  defaultStatus = "todo",
  onClose,
  onCreated,
}: {
  locale: "en" | "id";
  workspaceName: string;
  members: TaskMemberOption[];
  mode?: "full" | "quick";
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onCreated: (taskId: string) => void;
}) {
  const t = useTranslations("tasks");
  const te = useTranslations("tasks.errors");
  const quick = mode === "quick";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("title", title);
    formData.set("description", description);
    formData.set("status", status);
    formData.set("priority", priority);
    formData.set("assigneeId", assigneeId);
    formData.set("dueDate", dueDate);
    try {
      const result = await createTaskAction({}, formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.taskId) onCreated(result.taskId);
    } catch {
      setError("generic");
    } finally {
      setPending(false);
    }
  }

  return (
    <TaskModal labelledBy="create-task-title" onClose={onClose} wide={!quick}>
      <div className="flex items-start justify-between gap-4">
        <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-text">
          <Plus className="size-5" strokeWidth={2} />
        </span>
        <ModalCloseButton onClose={onClose} />
      </div>
      <p className="tf-kicker mt-4">{t(quick ? "quickAdd.kicker" : "createKicker")}</p>
      <h2 id="create-task-title" className="tf-display mt-1.5 text-[26px] leading-[31px] tracking-[-0.015em]">
        {t(quick ? "quickAdd.title" : "createTitle")}
      </h2>
      {quick ? <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">{t("quickAdd.body")}</p> : null}

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5" noValidate>
        {error ? <FormError message={te(error, { workspace: workspaceName })} /> : null}

        <TaskField id="task-new-title" label={t("fields.title")} hint={quick ? undefined : t("titleHint")}>
          <TaskInput
            id="task-new-title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t(quick ? "quickAdd.titlePlaceholder" : "titlePlaceholder")}
            autoComplete="off"
            autoFocus
            required
          />
        </TaskField>

        {!quick ? (
          <TaskField id="task-new-description" label={t("fields.description")} optional={t("optional")}>
            <TaskTextarea
              id="task-new-description"
              name="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("descriptionPlaceholder")}
              rows={4}
            />
          </TaskField>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TaskField id="task-new-status" label={t("fields.status")}>
            <TaskSelect
              id="task-new-status"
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

          <TaskField id="task-new-priority" label={t("fields.priority")}>
            <TaskSelect
              id="task-new-priority"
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

          <TaskField id="task-new-assignee" label={t("fields.assignee")} className="sm:col-span-2">
            <TaskSelect
              id="task-new-assignee"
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
          </TaskField>

          {!quick ? (
            <TaskField id="task-new-due" label={t("fields.dueDate")}>
              <TaskInput
                id="task-new-due"
                name="dueDate"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </TaskField>
          ) : null}
        </div>

        <p className="flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
          <Users aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
          <span>{t("visibleNote", { workspace: workspaceName })}</span>
        </p>

        <div className="mt-1 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={pending}>
            <Plus aria-hidden className="size-4" strokeWidth={2} />
            {quick
              ? pending
                ? t("quickAdd.adding")
                : t("quickAdd.add")
              : pending
                ? t("creating")
                : t("create")}
          </Button>
        </div>
      </form>
    </TaskModal>
  );
}
