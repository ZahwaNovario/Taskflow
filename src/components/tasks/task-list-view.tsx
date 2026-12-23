"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { TaskCardData } from "@/lib/tasks/types";
import { cn } from "@/lib/utils";

import { Avatar, DueBadge, PriorityBadge, StatusBadge } from "./task-badges";

const ROW_GRID =
  "md:grid md:grid-cols-[minmax(0,1fr)_118px_150px_126px] md:items-center md:gap-3 lg:grid-cols-[minmax(0,1fr)_126px_102px_168px_140px]";
const HEAD_GRID =
  "hidden md:grid md:grid-cols-[minmax(0,1fr)_118px_150px_126px] md:items-center md:gap-3 lg:grid-cols-[minmax(0,1fr)_126px_102px_168px_140px]";

export function TaskListView({
  locale,
  today,
  tasks,
  totalActive,
  matchedCount,
  onOpenTask,
  onLoadMore,
}: {
  locale: "en" | "id";
  today: string;
  tasks: TaskCardData[];
  /** All active tasks in the workspace (footer denominator, PRD VIEW-02). */
  totalActive: number;
  /** All tasks matching the current filters (may exceed the loaded rows -> Load more). */
  matchedCount: number;
  onOpenTask: (id: string) => void;
  onLoadMore: () => void;
}) {
  const t = useTranslations("tasks");
  const hasMore = tasks.length < matchedCount;

  return (
    <>
      <div className="mt-4 rounded-2xl border border-line bg-white shadow-card">
        <div
          className={cn(
            "rounded-t-2xl border-b border-paper-200 bg-paper-50 px-4 py-2.5 font-mono text-[10px] leading-[14px] font-medium tracking-[0.09em] text-muted uppercase",
            HEAD_GRID,
          )}
        >
          <span>{t("columns.task")}</span>
          <span>{t("columns.status")}</span>
          <span className="hidden lg:block">{t("columns.priority")}</span>
          <span>{t("columns.assignee")}</span>
          <span>{t("columns.dueDate")}</span>
        </div>

        {tasks.map((task) => (
          <Link
            key={task.id}
            href={`/tasks/${task.id}`}
            onClick={(event) => {
              if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                event.preventDefault();
                onOpenTask(task.id);
              }
            }}
            className={cn(
              "tf-focusable block border-b border-paper-150 px-4 py-3 no-underline transition-colors last:rounded-b-2xl last:border-b-0 hover:bg-paper-25",
              ROW_GRID,
            )}
          >
            <div className="min-w-0">
              <div className="text-[14px] leading-5 font-semibold text-ink-900">{task.title}</div>
              <div className="mt-0.5 text-[12.5px] leading-[18px] text-muted">
                {t("createdBy", { name: task.createdByName })}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 md:hidden">
                <StatusBadge status={task.status} label={t(`status.${task.status}`)} />
                <PriorityBadge priority={task.priority} label={t(`priority.${task.priority}`)} />
                <span className="inline-flex items-center gap-1.5 text-[12px] leading-4 text-ink-600">
                  {task.assigneeName ? (
                    <>
                      <Avatar name={task.assigneeName} className="size-5 text-[8.5px]" />
                      {task.assigneeName}
                    </>
                  ) : (
                    <span className="text-muted">{t("unassigned")}</span>
                  )}
                </span>
                {task.dueDate ? (
                  <DueBadge
                    dueDate={task.dueDate}
                    today={today}
                    status={task.status}
                    locale={locale}
                    className="text-[12px] leading-4"
                    iconClassName="size-3.5"
                  />
                ) : null}
              </div>
            </div>

            <div className="hidden md:block">
              <StatusBadge status={task.status} label={t(`status.${task.status}`)} />
            </div>
            <div className="hidden lg:block">
              <PriorityBadge priority={task.priority} label={t(`priority.${task.priority}`)} />
            </div>
            <div className="hidden min-w-0 items-center gap-1.5 md:flex">
              {task.assigneeName ? (
                <>
                  <Avatar name={task.assigneeName} />
                  <span className="truncate text-[13px] leading-5 text-ink-700">{task.assigneeName}</span>
                </>
              ) : (
                <span className="truncate text-[13px] leading-5 text-muted">{t("unassigned")}</span>
              )}
            </div>
            <div className="hidden md:block">
              {task.dueDate ? (
                <DueBadge
                  dueDate={task.dueDate}
                  today={today}
                  status={task.status}
                  locale={locale}
                  className="text-[13px] leading-5"
                  iconClassName="size-3.5"
                />
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[13px] leading-5 text-muted">—</span>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-[12.5px] leading-[18px] text-muted">
          {t("showing", { shown: tasks.length, total: totalActive })}
        </p>
        {hasMore ? (
          <Button type="button" variant="secondary" size="sm" onClick={onLoadMore}>
            {t("loadMore")}
          </Button>
        ) : null}
      </div>
    </>
  );
}
