"use client";

import { useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";

import { dueInfo } from "@/lib/tasks/filters";
import { formatDate } from "@/lib/format";
import { initialsOf } from "@/lib/names";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

const STATUS_PILL: Record<TaskStatus, string> = {
  todo: "bg-paper-200 text-ink-600",
  in_progress: "bg-cobalt-100 text-cobalt-700",
  done: "bg-green-100 text-green-700",
};

const STATUS_DOT: Record<TaskStatus, string> = {
  todo: "bg-ink-400",
  in_progress: "bg-cobalt-500",
  done: "bg-green-600",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: TaskStatus;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.04em] uppercase whitespace-nowrap",
        STATUS_PILL[status],
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[status])} />
      {label}
    </span>
  );
}

const PRIORITY_PILL: Record<TaskPriority, string> = {
  low: "bg-paper-200 text-ink-600",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

const PRIORITY_LEVEL: Record<TaskPriority, number> = { low: 1, medium: 2, high: 3 };

export function PriorityBadge({
  priority,
  label,
  className,
}: {
  priority: TaskPriority;
  label: string;
  className?: string;
}) {
  const level = PRIORITY_LEVEL[priority];
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.04em] uppercase whitespace-nowrap",
        PRIORITY_PILL[priority],
        className,
      )}
    >
      <span aria-hidden className="flex items-end gap-[2px]">
        {[0, 1, 2].map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-[3px] rounded-[1px] bg-current",
              bar === 0 ? "h-[5px]" : bar === 1 ? "h-[8px]" : "h-[11px]",
              bar >= level && "opacity-30",
            )}
          />
        ))}
      </span>
      {label}
    </span>
  );
}

const AVATAR_SIZE = {
  xs: "size-6 text-[9px]",
  sm: "size-7 text-[10px]",
  md: "size-9 text-[12.5px]",
};

export function Avatar({
  name,
  size = "xs",
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-ink-700 font-semibold tracking-[0.03em] text-white",
        AVATAR_SIZE[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/**
 * Due date with the PRD VIEW-04 overdue / due-today indicators.
 * Overdue = due_date < today and status != done; due today = due_date == today and status != done.
 */
export function DueBadge({
  dueDate,
  today,
  status,
  locale,
  className,
  iconClassName,
}: {
  dueDate: string | null;
  today: string;
  status: TaskStatus;
  locale: string;
  className?: string;
  iconClassName?: string;
}) {
  const t = useTranslations("tasks");
  if (!dueDate) return null;

  const info = dueInfo(dueDate, today, status);
  const icon = <CalendarDays aria-hidden className={cn("size-3.5 shrink-0", iconClassName)} strokeWidth={2} />;

  if (info.kind === "overdue") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 font-semibold whitespace-nowrap text-red-700", className)}>
        {icon}
        {t("due.overdue", { days: info.days })}
      </span>
    );
  }
  if (info.kind === "today") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 font-semibold whitespace-nowrap text-amber-700", className)}>
        {icon}
        {t("due.today")}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-ink-600", className)}>
      {icon}
      {formatDate(dueDate, locale, { weekday: "short", day: "numeric", month: "short" })}
    </span>
  );
}
