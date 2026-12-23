import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { TaskDetailClient } from "@/components/tasks/task-detail-client";
import { requireWorkspace } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { loadTaskDetail } from "@/lib/tasks/queries";
import { taskIdSchema } from "@/lib/validation/tasks";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tasks" });
  return { title: t("metaTitle") };
}

/** Direct-link page for a task (the board/list open the same view in a drawer/sheet). */
export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const ctx = await requireWorkspace(locale, `/${locale}/tasks/${id}`);
  const parsedId = taskIdSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const workspace = ctx.workspace;
  const activeLocale = locale === "id" ? "id" : "en";
  const t = await getTranslations("tasks");

  const supabase = await createClient();
  const detail = await loadTaskDetail(supabase, {
    taskId: parsedId.data,
    workspaceId: workspace.id,
    userId: ctx.user.id,
    role: workspace.role,
    unknownLabel: t("activity.unknownMember"),
  });
  if (!detail) notFound();

  return (
    <AppShell
      active="list"
      role={workspace.role}
      workspace={{ id: workspace.id, name: workspace.name, memberCount: workspace.memberCount }}
      user={{ name: ctx.profile.displayName }}
    >
      <TaskDetailClient
        locale={activeLocale}
        workspaceName={workspace.name}
        task={detail.task}
        members={detail.members}
        activities={detail.activities}
        permissions={detail.permissions}
      />
    </AppShell>
  );
}
