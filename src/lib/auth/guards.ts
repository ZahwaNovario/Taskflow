import "server-only";

import { redirect } from "next/navigation";

import { loginHref, normalizeLocale } from "./next-path";
import { getSessionContext, type SessionContext, type WorkspaceContext } from "./context";

/** Requires a signed-in user; otherwise redirects to the localized login page. */
export async function requireSession(locale: string, nextPath: string): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx) redirect(loginHref(normalizeLocale(locale), nextPath));
  return ctx;
}

/** Requires a signed-in user that belongs to a workspace. */
export async function requireWorkspace(
  locale: string,
  nextPath: string,
): Promise<SessionContext & { workspace: WorkspaceContext }> {
  const ctx = await requireSession(locale, nextPath);
  if (!ctx.workspace) redirect(`/${normalizeLocale(locale)}/onboarding`);
  return ctx as SessionContext & { workspace: WorkspaceContext };
}
