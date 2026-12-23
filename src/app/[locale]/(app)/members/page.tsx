import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppShell } from "@/components/layout/app-shell";
import { MembersClient, type InvitationRow, type MemberRow } from "@/components/members/members-client";
import { requireWorkspace } from "@/lib/auth/guards";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "members" });
  return { title: t("title") };
}

type RpcMember = {
  user_id: string;
  display_name: string;
  role: "owner" | "member";
  joined_at: string;
  email: string | null;
};

type RpcInvitation = {
  id: string;
  email: string;
  role: string;
  status: "pending" | "expired";
  invited_by: string;
  invited_by_name: string;
  created_at: string;
  expires_at: string;
};

export default async function MembersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await requireWorkspace(locale, `/${locale}/members`);
  const workspace = ctx.workspace;
  const activeLocale = locale === "id" ? "id" : "en";

  const supabase = await createClient();
  const { data: memberRows } = await supabase.rpc("get_workspace_members", {
    p_workspace_id: workspace.id,
  });

  const members: MemberRow[] = ((memberRows ?? []) as RpcMember[]).map((row) => ({
    userId: row.user_id,
    displayName: row.display_name,
    role: row.role,
    email: row.email,
    isYou: row.user_id === ctx.user.id,
  }));

  let invitations: InvitationRow[] = [];
  if (workspace.role === "owner") {
    const { data: invitationRows } = await supabase.rpc("list_workspace_invitations", {
      p_workspace_id: workspace.id,
    });
    invitations = ((invitationRows ?? []) as RpcInvitation[]).map((row) => ({
      id: row.id,
      email: row.email,
      status: row.status === "expired" ? "expired" : "pending",
      invitedByName: row.invited_by_name,
      invitedLabel: formatDate(row.created_at, activeLocale, { day: "numeric", month: "short" }),
      expiresLabel: formatDate(row.expires_at, activeLocale),
    }));
  }

  return (
    <AppShell
      active="members"
      role={workspace.role}
      workspace={{ id: workspace.id, name: workspace.name, memberCount: workspace.memberCount }}
      user={{ name: ctx.profile.displayName }}
    >
      <MembersClient
        locale={activeLocale}
        workspaceName={workspace.name}
        role={workspace.role}
        members={members}
        invitations={invitations}
      />
    </AppShell>
  );
}
