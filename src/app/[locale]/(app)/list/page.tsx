import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { TaskWorkspaceView } from "@/components/tasks/task-workspace-view";
import { requireWorkspace } from "@/lib/auth/guards";
import { parseTaskFilters, type SearchParamsRecord } from "@/lib/tasks/filters";
import { loadListViewProps } from "@/lib/tasks/view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tasks" });
  return { title: t("listMetaTitle") };
}

export default async function ListPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await requireWorkspace(locale, `/${locale}/list`);
  const workspace = ctx.workspace;
  const activeLocale = locale === "id" ? "id" : "en";
  const rawParams = await searchParams;
  const filters = parseTaskFilters(rawParams);
  const notice = Array.isArray(rawParams.notice) ? rawParams.notice[0] : rawParams.notice;
  const view = await loadListViewProps({
    locale: activeLocale,
    ctx: { user: ctx.user, workspace },
    filters,
  });

  return (
    <AppShell
      active="list"
      role={workspace.role}
      workspace={{ id: workspace.id, name: workspace.name, memberCount: workspace.memberCount }}
      user={{ name: ctx.profile.displayName }}
    >
      <TaskWorkspaceView
        locale={activeLocale}
        view="list"
        scope="all"
        basePath="/list"
        workspaceName={workspace.name}
        role={workspace.role}
        viewerId={ctx.user.id}
        initialNotice={notice === "trashed" ? "trashed" : null}
        {...view}
      />
    </AppShell>
  );
}
