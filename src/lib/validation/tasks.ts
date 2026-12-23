import { z } from "zod";

export const TASK_TITLE_MAX = 120;
export const TASK_DESCRIPTION_MAX = 5000;

export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar day in YYYY-MM-DD form (rejects 2026-02-31 and friends). */
export function isDateOnly(value: string): boolean {
  if (!DATE_ONLY.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day;
}

export const taskIdSchema = z.uuid();

const dateOnlySchema = z.string().refine(isDateOnly);

/** Field rules mirror docs/data-model.md §4.5 and the RPC validation in update_task/create_task. */
export const taskFormSchema = z.object({
  title: z.string().trim().min(1).max(TASK_TITLE_MAX),
  description: z.string().max(TASK_DESCRIPTION_MAX),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  assigneeId: z.uuid().nullable(),
  dueDate: dateOnlySchema.nullable(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

/** Read raw task form fields from FormData into the shape taskFormSchema expects. */
export function readTaskForm(formData: FormData): Record<string, unknown> {
  const text = (key: string) => String(formData.get(key) ?? "");
  const assigneeId = text("assigneeId").trim();
  const dueDate = text("dueDate").trim();
  return {
    title: text("title"),
    description: text("description"),
    status: text("status"),
    priority: text("priority"),
    assigneeId: assigneeId === "" ? null : assigneeId,
    dueDate: dueDate === "" ? null : dueDate,
  };
}

/** Map the first Zod issue to a stable task form error key (tasks.errors.*). */
export function taskFormErrorKey(issues: readonly { path: readonly PropertyKey[] }[]): string {
  const field = String(issues[0]?.path[0] ?? "");
  switch (field) {
    case "title":
      return "invalid_title";
    case "description":
      return "invalid_description";
    case "dueDate":
      return "invalid_due_date";
    case "assigneeId":
      return "invalid_assignee";
    default:
      return "invalid_input";
  }
}
