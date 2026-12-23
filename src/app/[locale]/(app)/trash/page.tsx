import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { TrashClient, type TrashItem } from "@/components/trash/trash-client";
import { requireWorkspace } from "@/lib/auth/guards";
import { formatRelative } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { fetchMembers } from "@/lib/tasks/queries";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "trash" });
  return { title: t("metaTitle") };
}

type TrashedRow = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  deleted_at: string;
  deleted_by: string | null;
};

const PAGE_LIMIT = 50;

/** Owner-only Trash page (PRD TRASH-01..04, docs/permissions.md). Members are redirected to the board. */
export default async function TrashPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await requireWorkspace(locale, `/${locale}/trash`);
  if (ctx.workspace.role !== "owner") redirect(`/${locale}/board`);

  const workspace = ctx.workspace;
  const activeLocale = locale === "id" ? "id" : "en";
  const raw = await searchParams;
  const rawPage = Number.parseInt(Array.isArray(raw.page) ? (raw.page[0] ?? "") : (raw.page ?? ""), 10);
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(1, rawPage), 200) : 1;
  const limit = PAGE_LIMIT * page;

  const supabase = await createClient();
  const t = await getTranslations("tasks");
  const [{ nameById }, trashRes] = await Promise.all([
    fetchMembers(supabase, workspace.id),
    supabase
      .from("tasks")
      .select("id, title, status, priority, assignee_id, deleted_at, deleted_by", { count: "exact" })
      .eq("workspace_id", workspace.id)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(limit),
  ]);

  const unknown = t("activity.unknownMember");
  const items: TrashItem[] = ((trashRes.data ?? []) as TrashedRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    assigneeName: row.assignee_id ? (nameById.get(row.assignee_id) ?? unknown) : null,
    deletedByName: row.deleted_by ? (nameById.get(row.deleted_by) ?? unknown) : unknown,
    deletedLabel: formatRelative(row.deleted_at, activeLocale),
  }));

  return (
    <AppShell
      active="trash"
      role={workspace.role}
      workspace={{ id: workspace.id, name: workspace.name, memberCount: workspace.memberCount }}
      user={{ name: ctx.profile.displayName }}
    >
      <TrashClient
        locale={activeLocale}
        workspaceName={workspace.name}
        items={items}
        totalCount={trashRes.count ?? items.length}
        page={page}
      />
    </AppShell>
  );
}
