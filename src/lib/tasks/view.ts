import "server-only";

import { getTranslations } from "next-intl/server";

import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getTodayInfo } from "@/lib/today";

import type { TaskFilters, TaskScope } from "./filters";
import { fetchBoardData, fetchListData, fetchMembers, toCardData, type RawTaskRow } from "./queries";
import type { TaskBoardData, TaskCardData, TaskMemberOption, TaskQuickCounts } from "./types";

type ViewContext = {
  user: { id: string };
  workspace: { id: string; name: string; role: "owner" | "member" };
};

export type BoardViewProps = {
  today: string;
  todayLabel: string;
  members: TaskMemberOption[];
  filters: TaskFilters;
  counts: TaskQuickCounts;
  board: TaskBoardData;
  loadError: boolean;
};

/** Server data for /board and /my (board view with scope all | mine). */
export async function loadBoardViewProps({
  locale,
  ctx,
  filters,
  scope,
}: {
  locale: "en" | "id";
  ctx: ViewContext;
  filters: TaskFilters;
  scope: TaskScope;
}): Promise<BoardViewProps> {
  const [{ today }, supabase, t] = await Promise.all([
    getTodayInfo(),
    createClient(),
    getTranslations({ locale, namespace: "tasks" }),
  ]);
  const [{ members, nameById }, result] = await Promise.all([
    fetchMembers(supabase, ctx.workspace.id),
    fetchBoardData(supabase, {
      workspaceId: ctx.workspace.id,
      filters,
      scope,
      userId: ctx.user.id,
      today,
    }),
  ]);

  const unknown = t("activity.unknownMember");
  const toCards = (rows: RawTaskRow[]): TaskCardData[] => toCardData(rows, nameById, unknown);
  const board: TaskBoardData = {
    todo: { tasks: toCards(result.columns.todo.tasks), count: result.columns.todo.count },
    in_progress: { tasks: toCards(result.columns.in_progress.tasks), count: result.columns.in_progress.count },
    done: { tasks: toCards(result.columns.done.tasks), count: result.columns.done.count },
  };

  return {
    today,
    todayLabel: formatDate(today, locale, { weekday: "long", day: "numeric", month: "long" }),
    members,
    filters,
    counts: result.counts,
    board,
    loadError: result.error,
  };
}

export type ListViewProps = {
  today: string;
  todayLabel: string;
  members: TaskMemberOption[];
  filters: TaskFilters;
  counts: TaskQuickCounts;
  list: { tasks: TaskCardData[]; count: number };
  loadError: boolean;
};

/** Server data for /list (list view with scope all). */
export async function loadListViewProps({
  locale,
  ctx,
  filters,
}: {
  locale: "en" | "id";
  ctx: ViewContext;
  filters: TaskFilters;
}): Promise<ListViewProps> {
  const [{ today }, supabase, t] = await Promise.all([
    getTodayInfo(),
    createClient(),
    getTranslations({ locale, namespace: "tasks" }),
  ]);
  const [{ members, nameById }, result] = await Promise.all([
    fetchMembers(supabase, ctx.workspace.id),
    fetchListData(supabase, {
      workspaceId: ctx.workspace.id,
      filters,
      scope: "all",
      userId: ctx.user.id,
      today,
    }),
  ]);

  return {
    today,
    todayLabel: formatDate(today, locale, { weekday: "long", day: "numeric", month: "long" }),
    members,
    filters,
    counts: result.counts,
    list: {
      tasks: toCardData(result.rows, nameById, t("activity.unknownMember")),
      count: result.count,
    },
    loadError: result.error,
  };
}
