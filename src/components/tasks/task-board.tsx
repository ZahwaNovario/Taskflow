"use client";

import { useSyncExternalStore, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Plus } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { Role } from "@/lib/nav";
import { dueInfo, TASK_STATUS_ORDER } from "@/lib/tasks/filters";
import type { TaskBoardData, TaskCardData } from "@/lib/tasks/types";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/lib/validation/tasks";

import { Avatar, DueBadge, PriorityBadge } from "./task-badges";

type CardProps = {
  task: TaskCardData;
  locale: string;
  today: string;
  canEdit: boolean;
  dragging: boolean;
  moving: boolean;
  onOpenTask: (id: string) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
};

function BoardCard({ task, locale, today, canEdit, dragging, moving, onOpenTask, onDragStart, onDragEnd }: CardProps) {
  const t = useTranslations("tasks");
  const info = dueInfo(task.dueDate, today, task.status);
  const tone =
    info.kind === "overdue"
      ? "border-line border-l-[3px] border-l-red-600"
      : info.kind === "today"
        ? "border-line border-l-[3px] border-l-amber-500"
        : "border-line";

  return (
    <Link
      href={`/tasks/${task.id}`}
      draggable={canEdit}
      onDragStart={(event) => {
        if (!canEdit) {
          event.preventDefault();
          return;
        }
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={(event) => {
        if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          onOpenTask(task.id);
        }
      }}
      className={cn(
        "tf-focusable block rounded-[14px] border bg-white p-3.5 no-underline shadow-card transition-shadow hover:shadow-pop md:p-4",
        tone,
        canEdit && "cursor-grab active:cursor-grabbing",
        dragging && "opacity-50",
        moving && "pointer-events-none opacity-50",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5">
          <PriorityBadge priority={task.priority} label={t(`priority.${task.priority}`)} />
          {task.status === "done" ? (
            <span aria-hidden className="grid size-[18px] place-items-center rounded-full bg-green-100 text-green-700">
              <Check className="size-[11px]" strokeWidth={2.6} />
            </span>
          ) : null}
        </span>
        <DueBadge
          dueDate={task.dueDate}
          today={today}
          status={task.status}
          locale={locale}
          className="text-[11.5px] leading-4"
          iconClassName="size-3"
        />
      </div>

      <div
        className={cn(
          "mt-2.5 text-[15px] leading-[21px] font-medium tracking-[-0.008em]",
          task.status === "done" ? "text-ink-600" : "text-ink-900",
        )}
      >
        {task.title}
      </div>
      {task.description.trim() ? (
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-[19px] text-ink-600">{task.description}</p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-paper-200 pt-2.5">
        {task.assigneeName ? (
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] leading-[18px] font-medium text-ink-600">
            <Avatar name={task.assigneeName} />
            <span className="truncate">{task.assigneeName}</span>
          </span>
        ) : (
          <span className="truncate text-[13px] leading-[18px] font-medium text-muted">{t("unassigned")}</span>
        )}
      </div>
    </Link>
  );
}

type BoardLayout = "mobile" | "tablet" | "desktop";

function subscribeBoardLayout(onChange: () => void) {
  const tablet = window.matchMedia("(min-width: 768px)");
  const desktop = window.matchMedia("(min-width: 1024px)");
  tablet.addEventListener("change", onChange);
  desktop.addEventListener("change", onChange);
  return () => {
    tablet.removeEventListener("change", onChange);
    desktop.removeEventListener("change", onChange);
  };
}

function getBoardLayout(): BoardLayout {
  if (window.matchMedia("(min-width: 1024px)").matches) return "desktop";
  if (window.matchMedia("(min-width: 768px)").matches) return "tablet";
  return "mobile";
}

// Server render uses the desktop markup; the client switches after hydration for mobile/tablet.
function getServerBoardLayout(): BoardLayout {
  return "desktop";
}

export function TaskBoard({
  locale,
  today,
  columns,
  role,
  viewerId,
  movingId,
  onOpenTask,
  onMove,
  onQuickAdd,
  onLoadMore,
}: {
  locale: "en" | "id";
  today: string;
  columns: TaskBoardData;
  role: Role;
  viewerId: string;
  movingId: string | null;
  onOpenTask: (id: string) => void;
  onMove: (taskId: string, status: TaskStatus) => void;
  onQuickAdd: (status: TaskStatus) => void;
  onLoadMore: () => void;
}) {
  const t = useTranslations("tasks");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [compactStatus, setCompactStatus] = useState<TaskStatus | null>(null);
  const layout = useSyncExternalStore(subscribeBoardLayout, getBoardLayout, getServerBoardLayout);

  const canEdit = (task: TaskCardData) =>
    role === "owner" || task.createdById === viewerId || task.assigneeId === viewerId;

  const dotFor = (status: TaskStatus) =>
    status === "in_progress" ? "bg-cobalt-500" : status === "done" ? "bg-green-600" : "bg-ink-400";

  function handleDrop(status: TaskStatus, taskId: string) {
    const current = TASK_STATUS_ORDER.flatMap((key) => columns[key].tasks).find((task) => task.id === taskId);
    if (!current || current.status === status) return;
    onMove(taskId, status);
  }

  const loadMoreButton = (count: number, shown: number, className?: string) =>
    count > shown ? (
      <button
        type="button"
        onClick={onLoadMore}
        className={cn(
          "tf-focusable flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-paper-400 bg-white/50 text-[12.5px] leading-[18px] font-semibold text-ink-600 hover:bg-white",
          className,
        )}
      >
        {t("loadMore")}
      </button>
    ) : null;

  if (layout !== "desktop") {
    const activeStatus =
      compactStatus ?? (columns.todo.tasks.length ? "todo" : columns.in_progress.tasks.length ? "in_progress" : "done");
    const activeColumn = columns[activeStatus];

    return (
      <div className="mt-4">
        <div
          role="group"
          aria-label={t("fields.status")}
          className="grid grid-cols-3 gap-1 rounded-[12px] bg-paper-200 p-1"
        >
          {TASK_STATUS_ORDER.map((status) => {
            const on = status === activeStatus;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={on}
                onClick={() => setCompactStatus(status)}
                className={cn(
                  "tf-focusable flex min-h-10 min-w-0 cursor-pointer flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 rounded-[9px] px-1.5 py-1.5 text-center text-[12px] leading-4 transition-colors",
                  on
                    ? "bg-white font-semibold text-ink-900 shadow-[0_1px_2px_rgba(27,26,23,0.12)]"
                    : "font-medium text-ink-600 hover:text-ink-900",
                )}
              >
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dotFor(status))} />
                  <span className="break-words">{t(`status.${status}`)}</span>
                </span>
                <span
                  className={cn(
                    "inline-flex h-4 min-w-[18px] shrink-0 items-center justify-center rounded-full px-1 font-mono text-[10px] leading-none font-semibold",
                    on ? "bg-paper-200 text-ink-700" : "bg-paper-100 text-ink-600",
                  )}
                >
                  {columns[status].count}
                </span>
              </button>
            );
          })}
        </div>

        <div
          aria-label={t(`status.${activeStatus}`)}
          className="mt-3.5 grid grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-4"
        >
          {activeColumn.tasks.length === 0 ? (
            <p className="rounded-[14px] border border-dashed border-paper-400 px-3.5 py-6 text-center text-[13px] leading-[19px] text-muted md:col-span-2">
              {t("columnEmpty")}
            </p>
          ) : (
            activeColumn.tasks.map((task) => (
              <BoardCard
                key={task.id}
                task={task}
                locale={locale}
                today={today}
                canEdit={canEdit(task)}
                dragging={draggingId === task.id}
                moving={movingId === task.id}
                onOpenTask={onOpenTask}
                onDragStart={() => setDraggingId(task.id)}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOver(null);
                }}
              />
            ))
          )}
          {loadMoreButton(activeColumn.count, activeColumn.tasks.length, "md:col-span-2")}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)] lg:gap-4 lg:overflow-visible lg:pb-0 xl:gap-5">
      {TASK_STATUS_ORDER.map((status, index) => {
        const col = columns[status];
        const dot = dotFor(status);
        return (
          <section
            key={status}
            aria-label={t(`status.${status}`)}
            className="w-[calc(100vw-64px)] max-w-[332px] shrink-0 snap-start md:w-[292px] md:max-w-none lg:flex lg:min-h-0 lg:w-auto lg:flex-col lg:rounded-2xl lg:border lg:border-paper-200 lg:bg-paper-100/60 lg:p-3"
          >
            <div className="flex shrink-0 items-center gap-2 border-b-2 border-ink-900 pb-2.5 lg:px-1">
              <span
                aria-hidden
                className="font-mono text-[11px] leading-4 font-semibold tracking-[0.08em] text-ink-500"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2 className="flex items-center gap-1.5 text-[14px] leading-5 font-semibold tracking-[-0.008em] text-ink-900">
                <span aria-hidden className={cn("size-2 rounded-full", dot)} />
                {t(`status.${status}`)}
              </h2>
              <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-paper-200 px-1.5 font-mono text-[10.5px] leading-none font-semibold text-ink-600">
                {col.count}
              </span>
              <button
                type="button"
                onClick={() => onQuickAdd(status)}
                aria-label={t("board.addToColumn", { column: t(`status.${status}`) })}
                title={t("board.addToColumn", { column: t(`status.${status}`) })}
                className="tf-focusable ml-auto grid size-7 cursor-pointer place-items-center rounded-lg text-ink-600 hover:bg-paper-200 hover:text-ink-900"
              >
                <Plus aria-hidden className="size-4" strokeWidth={2} />
              </button>
            </div>

            <div
              className={cn(
                "mt-3.5 flex flex-col gap-3 rounded-[14px] transition-colors lg:mt-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-0.5 lg:pb-0.5 lg:[scrollbar-width:thin]",
                dragOver === status && "bg-accent-soft/70 ring-2 ring-persimmon-200 ring-offset-2 ring-offset-canvas",
              )}
              onDragOver={(event) => {
                if (!draggingId) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (dragOver !== status) setDragOver(status);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOver(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const taskId = event.dataTransfer.getData("text/plain");
                setDragOver(null);
                setDraggingId(null);
                if (taskId) handleDrop(status, taskId);
              }}
            >
              {col.tasks.length === 0 ? (
                <p className="rounded-[14px] border border-dashed border-paper-400 px-3.5 py-4 text-[13px] leading-[19px] text-muted">
                  {t("columnEmpty")}
                </p>
              ) : (
                col.tasks.map((task) => (
                  <BoardCard
                    key={task.id}
                    task={task}
                    locale={locale}
                    today={today}
                    canEdit={canEdit(task)}
                    dragging={draggingId === task.id}
                    moving={movingId === task.id}
                    onOpenTask={onOpenTask}
                    onDragStart={() => setDraggingId(task.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOver(null);
                    }}
                  />
                ))
              )}

              {loadMoreButton(col.count, col.tasks.length)}
            </div>
          </section>
        );
      })}
    </div>
  );
}
