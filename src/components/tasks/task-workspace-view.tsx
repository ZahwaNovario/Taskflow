"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  ChevronDown,
  Inbox,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserPlus,
  X,
} from "lucide-react";

import { FormError, FormSuccess } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Role } from "@/lib/nav";
import {
  DEFAULT_TASK_FILTERS,
  filterPanelCount,
  hasAnyFilter,
  serializeTaskFilters,
  TASK_PRIORITY_ORDER,
  TASK_SEARCH_MAX,
  TASK_STATUS_ORDER,
  type TaskFilters,
  type TaskQuick,
  type TaskScope,
  type TaskSort,
} from "@/lib/tasks/filters";
import type { TaskBoardData, TaskCardData, TaskMemberOption, TaskQuickCounts } from "@/lib/tasks/types";
import { moveTaskAction } from "@/lib/tasks/actions";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

import { Avatar, PriorityBadge } from "./task-badges";
import { TaskBoard } from "./task-board";
import { TaskCreateDialog } from "./task-create-dialog";
import { TaskDrawer } from "./task-drawer";
import { TaskListView } from "./task-list-view";

const CHIP_BASE =
  "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12.5px] leading-4 font-medium whitespace-nowrap transition-colors";
const CHIP_OFF = "border-line bg-white text-ink-600 hover:border-paper-400 hover:bg-paper-50";
const CHIP_ON = "border-persimmon-200 bg-accent-soft text-accent-text";
const CHIP_COUNT_OFF = "font-mono text-[11px] leading-none font-semibold text-ink-500";
const CHIP_COUNT_ON = "font-mono text-[11px] leading-none font-semibold text-accent-text";

const QUICK_ORDER: TaskQuick[] = ["assigned", "created", "overdue", "today"];

type Props = {
  locale: "en" | "id";
  view: "board" | "list";
  scope: TaskScope;
  basePath: "/board" | "/list" | "/my";
  workspaceName: string;
  today: string;
  todayLabel: string;
  role: Role;
  viewerId: string;
  members: TaskMemberOption[];
  filters: TaskFilters;
  counts: TaskQuickCounts;
  board?: TaskBoardData;
  list?: { tasks: TaskCardData[]; count: number };
  initialNotice: "trashed" | null;
  loadError: boolean;
};

type Notice = { tone: "ok" | "error"; text: string };

export function TaskWorkspaceView({
  locale,
  view,
  scope,
  basePath,
  workspaceName,
  today,
  todayLabel,
  role,
  viewerId,
  members,
  filters,
  counts,
  board,
  list,
  initialNotice,
  loadError,
}: Props) {
  const t = useTranslations("tasks");
  const te = useTranslations("tasks.errors");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(filters.q);
  const [prevQ, setPrevQ] = useState(filters.q);
  if (prevQ !== filters.q) {
    setPrevQ(filters.q);
    setSearchInput(filters.q);
  }

  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPanelRef = useRef<HTMLDivElement>(null);
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const filtersWasOpenRef = useRef(false);
  const [createMode, setCreateMode] = useState<{ mode: "full" | "quick"; status: TaskStatus } | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(
    initialNotice === "trashed" ? { tone: "ok", text: t("noticeTrashed") } : null,
  );

  const includeSort = view === "list";

  function urlFor(next: TaskFilters): string {
    return `/${locale}${basePath}${serializeTaskFilters(next, { includeSort })}`;
  }

  function go(next: TaskFilters) {
    startTransition(() => {
      router.replace(urlFor(next), { scroll: false });
    });
  }

  function patchFilters(patch: Partial<TaskFilters>, opts: { resetPage?: boolean } = {}) {
    const next: TaskFilters = { ...filters, ...patch };
    if (opts.resetPage !== false && !("page" in patch)) next.page = 1;
    go(next);
  }

  // Debounced search: updates the URL after 350 ms of quiet typing.
  useEffect(() => {
    const value = searchInput.replace(/\s+/g, " ").trim().slice(0, TASK_SEARCH_MAX);
    if (value === filters.q) return;
    const timer = setTimeout(() => {
      const next: TaskFilters = { ...filters, q: value, page: 1 };
      startTransition(() => {
        router.replace(`/${locale}${basePath}${serializeTaskFilters(next, { includeSort })}`, { scroll: false });
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, filters, locale, basePath, includeSort, router, startTransition]);

  // Move focus into the filters popover / bottom sheet when it opens; return it to the button on close.
  useEffect(() => {
    if (filtersOpen) {
      filtersWasOpenRef.current = true;
      filterPanelRef.current?.focus({ preventScroll: true });
    } else if (filtersWasOpenRef.current) {
      filtersWasOpenRef.current = false;
      filtersButtonRef.current?.focus({ preventScroll: true });
    }
  }, [filtersOpen]);

  // Escape closes the filters popover / bottom sheet.
  useEffect(() => {
    if (!filtersOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filtersOpen]);

  const panelCount = filterPanelCount(filters);
  const anyFilter = hasAnyFilter(filters);
  const filteredCount = view === "list" ? (list?.count ?? 0) : board ? board.todo.count + board.in_progress.count + board.done.count : 0;
  const quickCounts: Record<TaskQuick, number> = {
    assigned: counts.assigned,
    created: counts.created,
    overdue: counts.overdue,
    today: counts.today,
  };

  const title = view === "list" ? t("listTitle") : scope === "mine" ? t("myTitle") : t("boardTitle");

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = searchInput.replace(/\s+/g, " ").trim().slice(0, TASK_SEARCH_MAX);
    if (value !== filters.q) patchFilters({ q: value });
  }

  function toggleQuick(quick: TaskQuick) {
    patchFilters({ quick: filters.quick === quick ? null : quick });
  }

  function togglePriority(priority: TaskPriority) {
    const next = filters.priority.includes(priority)
      ? filters.priority.filter((item) => item !== priority)
      : TASK_PRIORITY_ORDER.filter((item) => item === priority || filters.priority.includes(item));
    patchFilters({ priority: next });
  }

  function toggleStatus(status: TaskStatus) {
    const next = filters.status.includes(status)
      ? filters.status.filter((item) => item !== status)
      : TASK_STATUS_ORDER.filter((item) => item === status || filters.status.includes(item));
    patchFilters({ status: next });
  }

  function clearFilters() {
    go({ ...DEFAULT_TASK_FILTERS });
    setFiltersOpen(false);
  }

  function openCreate(mode: "full" | "quick", status: TaskStatus = "todo") {
    setCreateMode({ mode, status });
  }

  function handleCreated() {
    setCreateMode(null);
    setNotice({ tone: "ok", text: t("noticeCreated") });
    startTransition(() => {
      router.refresh();
    });
  }

  async function handleMove(taskId: string, status: TaskStatus) {
    if (movingId) return;
    setMovingId(taskId);
    setNotice(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("taskId", taskId);
    formData.set("status", status);
    try {
      const result = await moveTaskAction({}, formData);
      if (result.error) setNotice({ tone: "error", text: te(result.error, { workspace: workspaceName }) });
    } catch {
      setNotice({ tone: "error", text: te("generic") });
    } finally {
      setMovingId(null);
      startTransition(() => {
        router.refresh();
      });
    }
  }

  const searchField = (id: string) => (
    <div className="relative w-full md:w-[248px]">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
        strokeWidth={2}
      />
      <input
        id={id}
        type="text"
        role="searchbox"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        placeholder={t("searchPlaceholder")}
        aria-label={t("searchLabel")}
        autoComplete="off"
        spellCheck={false}
        className="h-10 w-full rounded-[10px] border border-line bg-white pr-9 pl-9 text-[14px] leading-5 text-ink-900 shadow-[0_1px_2px_rgba(27,26,23,0.03)] outline-none placeholder:text-ink-500 focus:border-cobalt-500 focus:shadow-[var(--focus-ring)]"
      />
      {searchInput ? (
        <button
          type="button"
          onClick={() => setSearchInput("")}
          aria-label={t("searchClear")}
          title={t("searchClear")}
          className="tf-focusable absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-ink-500 hover:bg-paper-200 hover:text-ink-900"
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );

  function quickChip(quick: TaskQuick) {
    const on = filters.quick === quick;
    return (
      <button
        key={quick}
        type="button"
        aria-pressed={on}
        onClick={() => toggleQuick(quick)}
        className={cn(CHIP_BASE, on ? CHIP_ON : CHIP_OFF)}
      >
        {t(`chips.${quick}`)}
        <span className={on ? CHIP_COUNT_ON : CHIP_COUNT_OFF}>{quickCounts[quick]}</span>
      </button>
    );
  }

  const scopeLinkClass = (on: boolean) =>
    cn(
      "tf-focusable inline-flex h-[30px] items-center rounded-lg px-3 text-[13px] leading-[18px] no-underline transition-colors",
      on ? "bg-white font-semibold text-ink-900 shadow-[0_1px_2px_rgba(27,26,23,0.12)]" : "font-medium text-ink-600 hover:text-ink-900",
    );

  const assigneeOptions = [
    { value: "anyone", label: t("filters.anyone") },
    { value: "unassigned", label: t("unassigned") },
    ...members.map((member) => ({ value: member.userId, label: member.displayName })),
  ];

  return (
    <div
      className={cn(
        "px-4 pt-6 pb-24 md:px-6 md:pt-5 md:pb-10 xl:px-8 xl:pt-6",
        // Board view fills the desktop viewport so each status column scrolls independently.
        view === "board" && "lg:flex lg:h-full lg:flex-col lg:overflow-hidden lg:pb-6",
      )}
    >
      {/* Page head */}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="tf-kicker text-accent-text">
            {view === "list"
              ? t("listKicker", { workspace: workspaceName, sort: t(`sortBy.${filters.sort}`) })
              : t("boardKicker", { workspace: workspaceName, date: todayLabel })}
          </p>
          <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.022em] md:text-[32px] md:leading-[36px] xl:text-[36px] xl:leading-[40px]">
            {title}
          </h1>
        </div>
        <div className="hidden items-center gap-2.5 pt-1 md:flex">
          <form onSubmit={submitSearch} role="search">
            {searchField("task-search-desktop")}
          </form>
          <Button type="button" onClick={() => openCreate("full")}>
            <Plus aria-hidden className="size-4" strokeWidth={2} />
            {t("newTask")}
          </Button>
        </div>
      </div>

      {/* Mobile search */}
      <form onSubmit={submitSearch} role="search" className="mt-3 md:hidden">
        {searchField("task-search-mobile")}
      </form>

      {/* Toolbar */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={t("scopeLabel")}
          className="inline-flex items-center gap-0.5 rounded-[10px] bg-paper-200 p-[3px]"
        >
          <Link
            href={view === "list" ? "/list" : "/board"}
            aria-current={scope === "all" ? "page" : undefined}
            className={scopeLinkClass(scope === "all")}
          >
            {t("scope.all")}
          </Link>
          <Link href="/my" aria-current={scope === "mine" ? "page" : undefined} className={scopeLinkClass(scope === "mine")}>
            {t("scope.mine")}
          </Link>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">{QUICK_ORDER.map(quickChip)}</div>

        <div className="relative ml-auto flex items-center gap-2">
          {view === "list" ? (
            <div className="relative">
              <label htmlFor="task-sort" className="sr-only">
                {t("sortLabel")}
              </label>
              <select
                id="task-sort"
                value={filters.sort}
                onChange={(event) => patchFilters({ sort: event.target.value as TaskSort })}
                className="h-8 cursor-pointer appearance-none rounded-full border border-line bg-white pr-7 pl-3 text-[12.5px] leading-4 font-medium text-ink-600 outline-none hover:border-paper-400 focus:border-cobalt-500 focus:shadow-[var(--focus-ring)]"
              >
                {(["due", "priority", "updated", "created"] as TaskSort[]).map((option) => (
                  <option key={option} value={option}>
                    {t(`sortOptions.${option}`)}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-ink-500"
                strokeWidth={2}
              />
            </div>
          ) : null}

          <button
            ref={filtersButtonRef}
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-haspopup="dialog"
            className={cn(CHIP_BASE, panelCount > 0 ? CHIP_ON : CHIP_OFF)}
          >
            <SlidersHorizontal aria-hidden className="size-3.5" strokeWidth={2} />
            {t("chips.filters")}
            {panelCount > 0 ? <span className={CHIP_COUNT_ON}>{panelCount}</span> : null}
          </button>

          {filtersOpen ? (
            <>
              <div
                className="fixed inset-0 z-40 bg-ink-950/55 md:hidden"
                onClick={() => setFiltersOpen(false)}
                aria-hidden
              />
              <div
                ref={filterPanelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={t("chips.filters")}
                className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[22px] border border-white/60 bg-paper-50 p-5 shadow-raised outline-none md:absolute md:inset-auto md:top-[calc(100%+8px)] md:right-0 md:z-30 md:max-h-[70dvh] md:w-[368px] md:rounded-2xl md:border-line md:p-4 md:shadow-pop"
              >
                <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-paper-400 md:hidden" />
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14px] leading-5 font-semibold text-ink-900">{t("chips.filters")}</h2>
                  <div className="flex items-center gap-1">
                    {anyFilter ? (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="tf-focusable h-8 cursor-pointer rounded-lg px-2 text-[12px] leading-4 font-semibold text-accent-text hover:bg-accent-soft"
                      >
                        {t("clearAll")}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setFiltersOpen(false)}
                      aria-label={t("close")}
                      title={t("close")}
                      className="tf-focusable grid size-8 cursor-pointer place-items-center rounded-lg text-ink-600 hover:bg-paper-200 hover:text-ink-900"
                    >
                      <X aria-hidden className="size-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-3.5">
                  <div>
                    <div className="tf-kicker text-[10px]">{t("filters.quick")}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">{QUICK_ORDER.map(quickChip)}</div>
                  </div>

                  <div>
                    <div className="tf-kicker text-[10px]">{t("fields.status")}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {TASK_STATUS_ORDER.map((status) => {
                        const on = filters.status.includes(status);
                        return (
                          <button
                            key={status}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleStatus(status)}
                            className={cn(CHIP_BASE, "h-7 px-2.5 text-[12px]", on ? CHIP_ON : CHIP_OFF)}
                          >
                            {t(`status.${status}`)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="tf-kicker text-[10px]">{t("fields.priority")}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {TASK_PRIORITY_ORDER.map((priority) => {
                        const on = filters.priority.includes(priority);
                        return (
                          <button
                            key={priority}
                            type="button"
                            aria-pressed={on}
                            onClick={() => togglePriority(priority)}
                            className={cn(CHIP_BASE, "h-7 gap-1 px-2.5 text-[12px]", on ? CHIP_ON : CHIP_OFF)}
                          >
                            <PriorityBadge priority={priority} label={t(`priority.${priority}`)} className="h-4 bg-transparent px-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="tf-kicker text-[10px]">{t("fields.assignee")}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {assigneeOptions.map((option) => {
                        const on = filters.assignee === option.value;
                        const member = members.find((item) => item.userId === option.value);
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={on}
                            onClick={() => patchFilters({ assignee: option.value })}
                            className={cn(CHIP_BASE, "h-7 gap-1.5 px-2.5 text-[12px]", on ? CHIP_ON : CHIP_OFF)}
                          >
                            {member ? <Avatar name={member.displayName} className="size-4 text-[8px]" /> : null}
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-paper-200 pt-3">
                  <span className="text-[12.5px] leading-[18px] text-muted">
                    {t("filters.match", { shown: filteredCount, total: counts.totalActive })}
                  </span>
                  <Button type="button" size="sm" onClick={() => setFiltersOpen(false)}>
                    {t("filters.show", { count: filteredCount })}
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div className="mt-4 max-w-[720px]">
          {notice.tone === "ok" ? <FormSuccess message={notice.text} /> : <FormError message={notice.text} />}
        </div>
      ) : null}

      {isPending ? (
        <p role="status" className="tf-kicker mt-4 flex items-center gap-2 text-accent-text">
          <Loader2 aria-hidden className="size-3.5 animate-spin" strokeWidth={2} />
          {t("loading")}
        </p>
      ) : null}

      {loadError ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-paper-400 bg-white/60 px-4 py-12 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-[16px] bg-red-100 text-red-700">
            <AlertTriangle className="size-6" strokeWidth={1.9} />
          </span>
          <h2 className="tf-display mt-4 text-[26px] leading-[31px] md:text-[30px] md:leading-[35px]">
            {t("errorTitle")}
          </h2>
          <p className="mt-2 max-w-[440px] text-[14px] leading-[22px] text-fg-secondary">{t("errorBody")}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" onClick={() => startTransition(() => router.refresh())}>
              <RotateCcw aria-hidden className="size-4" strokeWidth={2} />
              {t("tryAgain")}
            </Button>
            {view === "board" ? (
              <Button type="button" variant="secondary" onClick={() => router.push(`/${locale}/list`)}>
                {t("openList")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : counts.totalActive === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-paper-400 bg-white/60 px-4 py-12 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-[16px] bg-accent-soft text-accent-text">
            <Inbox className="size-6" strokeWidth={1.9} />
          </span>
          <p className="tf-kicker mt-4 text-accent-text">{t("freshKicker")}</p>
          <h2 className="tf-display mt-1.5 text-[26px] leading-[31px] md:text-[30px] md:leading-[35px]">{t("emptyTitle")}</h2>
          <p className="mt-2 max-w-[440px] text-[14px] leading-[22px] text-fg-secondary">{t("emptyBody")}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" onClick={() => openCreate("full")}>
              <Plus aria-hidden className="size-4" strokeWidth={2} />
              {t("emptyCta")}
            </Button>
            {role === "owner" ? (
              <Button type="button" variant="secondary" onClick={() => router.push(`/${locale}/members`)}>
                <UserPlus aria-hidden className="size-4" strokeWidth={2} />
                {t("freshInvite")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : filteredCount === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-paper-400 bg-white/60 px-4 py-12 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-[16px] bg-accent-soft text-accent-text">
            <Search className="size-6" strokeWidth={1.9} />
          </span>
          <p className="tf-kicker mt-4 text-accent-text">{title}</p>
          <h2 className="tf-display mt-1.5 text-[26px] leading-[31px] md:text-[30px] md:leading-[35px]">{t("noMatchTitle")}</h2>
          <p className="mt-2 max-w-[440px] text-[14px] leading-[22px] text-fg-secondary">{t("noMatchBody")}</p>
          <div className="mt-5">
            <Button type="button" variant="secondary" onClick={clearFilters}>
              <RotateCcw aria-hidden className="size-4" strokeWidth={2} />
              {t("clearFilters")}
            </Button>
          </div>
        </div>
      ) : (
        <div
          aria-busy={isPending}
          className={cn(
            "transition-opacity",
            isPending && "opacity-60",
            view === "board" && "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col",
          )}
        >
          {view === "list" && list ? (
            <TaskListView
              locale={locale}
              today={today}
              tasks={list.tasks}
              totalActive={counts.totalActive}
              matchedCount={list.count}
              onOpenTask={setOpenTaskId}
              onLoadMore={() => patchFilters({ page: filters.page + 1 }, { resetPage: false })}
            />
          ) : board ? (
            <TaskBoard
              locale={locale}
              today={today}
              columns={board}
              role={role}
              viewerId={viewerId}
              movingId={movingId}
              onOpenTask={setOpenTaskId}
              onMove={handleMove}
              onQuickAdd={(status) => openCreate("quick", status)}
              onLoadMore={() => patchFilters({ page: filters.page + 1 }, { resetPage: false })}
            />
          ) : null}
        </div>
      )}

      {/* Mobile FAB -> quick add sheet */}
      <button
        type="button"
        onClick={() => openCreate("quick", "todo")}
        aria-label={t("newTask")}
        title={t("newTask")}
        className="tf-focusable fixed right-[18px] bottom-[86px] z-30 grid size-[54px] cursor-pointer place-items-center rounded-full bg-persimmon-500 text-white shadow-raised transition-colors hover:bg-persimmon-600 md:hidden"
      >
        <Plus aria-hidden className="size-6" strokeWidth={2.2} />
      </button>

      {createMode ? (
        <TaskCreateDialog
          key={`${createMode.mode}-${createMode.status}`}
          locale={locale}
          workspaceName={workspaceName}
          members={members}
          mode={createMode.mode}
          defaultStatus={createMode.status}
          onClose={() => setCreateMode(null)}
          onCreated={handleCreated}
        />
      ) : null}

      {openTaskId ? (
        <TaskDrawer
          key={openTaskId}
          locale={locale}
          workspaceName={workspaceName}
          taskId={openTaskId}
          onClose={() => setOpenTaskId(null)}
          onChanged={() =>
            startTransition(() => {
              router.refresh();
            })
          }
          onDeleted={() => {
            setOpenTaskId(null);
            setNotice({ tone: "ok", text: t("noticeTrashed") });
            startTransition(() => {
              router.refresh();
            });
          }}
        />
      ) : null}
    </div>
  );
}
