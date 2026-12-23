import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { SettingsClient } from "@/components/settings/settings-client";
import { requireWorkspace } from "@/lib/auth/guards";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "settings" });
  return { title: t("metaTitle") };
}

type RpcMember = { user_id: string; display_name: string; role: "owner" | "member" };

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await requireWorkspace(locale, `/${locale}/settings`);
  const workspace = ctx.workspace;
  const activeLocale = locale === "id" ? "id" : "en";

  const supabase = await createClient();
  const { data: memberRows } = await supabase.rpc("get_workspace_members", {
    p_workspace_id: workspace.id,
  });
  const ownerRow = ((memberRows ?? []) as RpcMember[]).find((row) => row.role === "owner");
  const ownerName = ownerRow?.display_name ?? ctx.profile.displayName;

  const todayLabel = formatDate(new Date(), activeLocale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <AppShell
      active="settings"
      role={workspace.role}
      workspace={{ id: workspace.id, name: workspace.name, memberCount: workspace.memberCount }}
      user={{ name: ctx.profile.displayName }}
    >
      <SettingsClient
        locale={activeLocale}
        role={workspace.role}
        workspaceName={workspace.name}
        memberCount={workspace.memberCount}
        displayName={ctx.profile.displayName}
        email={ctx.user.email}
        ownerName={ownerName}
        todayLabel={todayLabel}
      />
    </AppShell>
  );
}
