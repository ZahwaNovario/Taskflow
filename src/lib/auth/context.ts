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

type WorkspaceRow = {
  id: string;
  name: string;
  workspace_members: { count: number }[] | null;
};

type MembershipRow = {
  workspace_id: string;
  role: UserRole;
  workspaces: WorkspaceRow | WorkspaceRow[] | null;
};

/**
 * Single source of session + workspace context for Server Components.
 * Verifies the session with auth.getClaims() (local JWT signature check for asymmetric
 * signing keys, Auth-server fallback for symmetric keys) — not just a decoded cookie.
 */
export const getSessionContext = cache(async (): Promise<SessionContext | null> => {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (claimsError || !claims?.sub) return null;

  const userId = claims.sub;
  const email = typeof claims.email === "string" ? claims.email : "";

  // Profile + membership (+ workspace + member count in one embed) run in parallel.
  const [{ data: profileRow }, { data: membershipRow }] = await Promise.all([
    supabase.from("profiles").select("display_name, locale").eq("id", userId).maybeSingle(),
    supabase
      .from("workspace_members")
      .select("workspace_id, role, workspaces(id, name, workspace_members(count))")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const metadata = claims.user_metadata as { display_name?: unknown } | undefined;
  const metadataName = typeof metadata?.display_name === "string" ? metadata.display_name.trim() : "";
  const fallbackName = metadataName || email.split("@")[0] || "Member";

  const profile = {
    displayName: (profileRow?.display_name as string | undefined) ?? fallbackName,
    locale: profileRow?.locale === "id" ? ("id" as const) : ("en" as const),
  };

  let workspace: WorkspaceContext | null = null;
  const membership = membershipRow as MembershipRow | null;
  if (membership) {
    const ws = Array.isArray(membership.workspaces) ? membership.workspaces[0] : membership.workspaces;
    workspace = {
      id: membership.workspace_id,
      name: ws?.name ?? "",
      role: membership.role,
      memberCount: ws?.workspace_members?.[0]?.count ?? 1,
    };
  }

  return {
    user: { id: userId, email },
    profile,
    workspace,
  };
});
