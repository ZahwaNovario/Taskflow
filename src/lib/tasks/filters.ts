import {
  taskPrioritySchema,
  taskStatusSchema,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/validation/tasks";

export const TASK_PAGE_SIZE = 50;
export const TASK_SEARCH_MAX = 100;

export const TASK_SORTS = ["due", "priority", "updated", "created"] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

export const TASK_QUICKS = ["assigned", "created", "overdue", "today"] as const;
export type TaskQuick = (typeof TASK_QUICKS)[number];

export type TaskScope = "all" | "mine";

export const TASK_STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "done"];
export const TASK_PRIORITY_ORDER: TaskPriority[] = ["high", "medium", "low"];

export type TaskFilters = {
  q: string;
  quick: TaskQuick | null;
  priority: TaskPriority[];
  status: TaskStatus[];
  /** "anyone" | "unassigned" | member uuid */
  assignee: string;
  sort: TaskSort;
  /** Load-more multiplier: page 2 shows up to 100 rows (50 per page). */
  page: number;
};

export const DEFAULT_TASK_FILTERS: TaskFilters = {
  q: "",
  quick: null,
  priority: [],
  status: [],
  assignee: "anyone",
  sort: "due",
  page: 1,
};

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function parseList<T extends string>(raw: string, allowed: readonly T[]): T[] {
  const wanted = new Set(raw.split(",").map((value) => value.trim()).filter(Boolean));
  return allowed.filter((value) => wanted.has(value));
}

/** Parse and validate the URL search params shared by /board, /my and /list (VIEW-02..04). */
export function parseTaskFilters(params: SearchParamsRecord): TaskFilters {
  const q = first(params.q).replace(/\s+/g, " ").trim().slice(0, TASK_SEARCH_MAX);

  const rawQuick = first(params.quick);
  const quick = (TASK_QUICKS as readonly string[]).includes(rawQuick) ? (rawQuick as TaskQuick) : null;

  const priority = parseList(first(params.priority), taskPrioritySchema.options);
  const status = parseList(first(params.status), taskStatusSchema.options);

  const rawAssignee = first(params.assignee).trim();
  const assignee = rawAssignee === "unassigned" || UUID_RE.test(rawAssignee) ? rawAssignee : "anyone";

  const rawSort = first(params.sort);
  const sort = (TASK_SORTS as readonly string[]).includes(rawSort) ? (rawSort as TaskSort) : "due";

  const rawPage = Number.parseInt(first(params.page), 10);
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(1, rawPage), 200) : 1;

  return { q, quick, priority, status, assignee, sort, page };
}

/** Serialize filters back to a query string, omitting defaults. */
export function serializeTaskFilters(filters: TaskFilters, opts: { includeSort?: boolean } = {}): string {
  const includeSort = opts.includeSort !== false;
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.quick) params.set("quick", filters.quick);
  if (filters.priority.length > 0) params.set("priority", filters.priority.join(","));
  if (filters.status.length > 0) params.set("status", filters.status.join(","));
  if (filters.assignee !== "anyone") params.set("assignee", filters.assignee);
  if (includeSort && filters.sort !== "due") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** Any narrowing filter/search active (quick chip or filter panel or search). */
export function hasAnyFilter(filters: TaskFilters): boolean {
  return (
    Boolean(filters.q) ||
    filters.quick !== null ||
    filters.priority.length > 0 ||
    filters.status.length > 0 ||
    filters.assignee !== "anyone"
  );
}

/** Badge number for the Filters button: panel groups only (quick chips are visible on the toolbar). */
export function filterPanelCount(filters: TaskFilters): number {
  return filters.priority.length + filters.status.length + (filters.assignee !== "anyone" ? 1 : 0);
}

/** PostgREST `or` expression for the case-insensitive title/description search. */
export function searchOrExpression(q: string): string {
  const escaped = q.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const pattern = `"*${escaped}*"`;
  return `title.ilike.${pattern},description.ilike.${pattern}`;
}

export type DueKind = "none" | "overdue" | "today" | "upcoming";

const DAY_MS = 86_400_000;

function dateOnlyToUtc(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

/**
 * Overdue = due_date < today and not done; due today = due_date == today and not done
 * (PRD VIEW-04). Both dates are calendar days, compared in UTC so DST never shifts them.
 */
export function dueInfo(dueDate: string | null, today: string, status: TaskStatus): { kind: DueKind; days: number } {
  if (!dueDate) return { kind: "none", days: 0 };
  const days = Math.round((dateOnlyToUtc(dueDate) - dateOnlyToUtc(today)) / DAY_MS);
  if (status !== "done" && days < 0) return { kind: "overdue", days: -days };
  if (status !== "done" && days === 0) return { kind: "today", days: 0 };
  return { kind: "upcoming", days };
}
