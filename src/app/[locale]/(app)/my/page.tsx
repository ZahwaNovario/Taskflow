import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { TaskWorkspaceView } from "@/components/tasks/task-workspace-view";
import { requireWorkspace } from "@/lib/auth/guards";
import { parseTaskFilters, type SearchParamsRecord } from "@/lib/tasks/filters";
import { loadBoardViewProps } from "@/lib/tasks/view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tasks" });
  return { title: t("myTitle") };
}

/** My tasks: the board view scoped to active tasks created by me or assigned to me (PRD VIEW-04). */
export default async function MyTasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await requireWorkspace(locale, `/${locale}/my`);
  const workspace = ctx.workspace;
  const activeLocale = locale === "id" ? "id" : "en";
  const filters = parseTaskFilters(await searchParams);
  const view = await loadBoardViewProps({
    locale: activeLocale,
    ctx: { user: ctx.user, workspace },
    filters,
    scope: "mine",
  });

  return (
    <AppShell
      active="my"
      role={workspace.role}
      workspace={{ id: workspace.id, name: workspace.name, memberCount: workspace.memberCount }}
      user={{ name: ctx.profile.displayName }}
    >
      <TaskWorkspaceView
        locale={activeLocale}
        view="board"
        scope="mine"
        basePath="/my"
        workspaceName={workspace.name}
        role={workspace.role}
        viewerId={ctx.user.id}
        initialNotice={null}
        {...view}
      />
    </AppShell>
  );
}
