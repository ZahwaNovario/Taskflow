import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type UserRole = "owner" | "member";

export type WorkspaceContext = {
  id: string;
  name: string;
  role: UserRole;
  memberCount: number;
};

export type SessionContext = {
  user: { id: string; email: string };
  profile: { displayName: string; locale: "en" | "id" };
  workspace: WorkspaceContext | null;
};

type MembershipRow = {
  workspace_id: string;
  role: UserRole;
  workspaces: { id: string; name: string } | { id: string; name: string }[] | null;
};

/**
 * Single source of session + workspace context for Server Components.
 * Always asks auth.getUser() (validated with Supabase Auth, not just a decoded cookie).
 */
export const getSessionContext = cache(async (): Promise<SessionContext | null> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profileRow }, { data: membershipRow }] = await Promise.all([
    supabase.from("profiles").select("display_name, locale").eq("id", user.id).maybeSingle(),
    supabase
      .from("workspace_members")
      .select("workspace_id, role, workspaces(id, name)")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const email = user.email ?? "";
  const fallbackName = (user.user_metadata?.display_name as string | undefined)?.trim() || email.split("@")[0] || "Member";

  const profile = {
    displayName: (profileRow?.display_name as string | undefined) ?? fallbackName,
    locale: profileRow?.locale === "id" ? ("id" as const) : ("en" as const),
  };

  let workspace: WorkspaceContext | null = null;
  const membership = membershipRow as MembershipRow | null;
  if (membership) {
    const ws = Array.isArray(membership.workspaces) ? membership.workspaces[0] : membership.workspaces;
    const { count } = await supabase
      .from("workspace_members")
      .select("user_id", { count: "exact", head: true })
      .eq("workspace_id", membership.workspace_id);

    workspace = {
      id: membership.workspace_id,
      name: ws?.name ?? "",
      role: membership.role,
      memberCount: count ?? 1,
    };
  }

  return {
    user: { id: user.id, email },
    profile,
    workspace,
  };
});
