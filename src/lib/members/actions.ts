"use server";

import { createHash, randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getSessionContext } from "@/lib/auth/context";
import { sendInvitationEmail } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";
import { getOrigin } from "@/lib/url";
import { emailSchema, localeSchema } from "@/lib/validation/auth";

import type { MemberActionState } from "./form-state";
import {
  countPendingInvitations,
  INVITE_TTL_MS,
  isResendCoolingDown,
  MAX_PENDING_INVITATIONS,
  type InvitationSummary,
} from "./limits";

function localeFrom(formData: FormData): "en" | "id" {
  const parsed = localeSchema.safeParse(formData.get("locale"));
  return parsed.success ? parsed.data : "en";
}

function newToken(): string {
  return randomBytes(32).toString("base64url");
}

function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function expiryIso(): string {
  return new Date(Date.now() + INVITE_TTL_MS).toISOString();
}

/** Map a PostgREST RPC error message to an i18n key in members.errors. */
function rpcErrorCode(message: string | undefined, map: Record<string, string>, fallback = "generic"): string {
  const text = message ?? "";
  for (const [needle, code] of Object.entries(map)) {
    if (text.includes(needle)) return code;
  }
  return fallback;
}

function emailErrorCode(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  return message === "EMAIL_NOT_CONFIGURED" ? "email_not_configured" : "email_failed";
}

/** Owner-only: create a pending invitation, send the email, return a dev link when email is not configured. */
export async function inviteMemberAction(_prev: MemberActionState, formData: FormData): Promise<MemberActionState> {
  const locale = localeFrom(formData);
  const rawEmail = String(formData.get("email") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired", email: rawEmail };
  if (!ctx.workspace) return { error: "generic", email: rawEmail };
  if (ctx.workspace.role !== "owner") return { error: "forbidden", email: rawEmail };

  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) return { error: "invalid_email", email: rawEmail };
  const email = parsedEmail.data;

  const supabase = await createClient();
  // Abuse guard: cap pending invitations per workspace (no schema change required).
  const { data: invitationRows, error: listError } = await supabase.rpc("list_workspace_invitations", {
    p_workspace_id: ctx.workspace.id,
  });
  if (listError) return { error: "generic", email };
  if (countPendingInvitations((invitationRows ?? []) as InvitationSummary[]) >= MAX_PENDING_INVITATIONS) {
    return { error: "too_many_pending", email };
  }

  const token = newToken();
  const tokenHash = hashToken(token);
  const expiresAt = expiryIso();

  const { data: invitationId, error } = await supabase.rpc("create_invitation", {
    p_workspace_id: ctx.workspace.id,
    p_email: email,
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
  });

  if (error || typeof invitationId !== "string") {
    const code = rpcErrorCode(error?.message, {
      FORBIDDEN: "forbidden",
      ALREADY_MEMBER: "already_member",
      ALREADY_PENDING: "already_pending",
      INVALID_INPUT: "invalid_email",
      UNAUTHENTICATED: "session_expired",
    });
    return { error: code, email };
  }

  const origin = await getOrigin();
  const inviteUrl = `${origin}/${locale}/invite/${token}`;

  try {
    const delivery = await sendInvitationEmail({
      to: email,
      workspaceName: ctx.workspace.name,
      inviterName: ctx.profile.displayName,
      url: inviteUrl,
      expiresAt: new Date(expiresAt),
    });
    revalidatePath(`/${locale}/members`);
    return {
      ok: true,
      mode: delivery.mode,
      email,
      inviteUrl: delivery.mode === "dev" ? inviteUrl : undefined,
    };
  } catch (err) {
    // Email failed: roll the invitation back so the owner can simply try again.
    await supabase.rpc("revoke_invitation", { p_invitation_id: invitationId });
    return { error: emailErrorCode(err), email };
  }
}

/** Owner-only: rotate the token + expiry of a pending/expired invitation and send a fresh email. */
export async function resendInvitationAction(_prev: MemberActionState, formData: FormData): Promise<MemberActionState> {
  const locale = localeFrom(formData);
  const invitationId = String(formData.get("invitationId") ?? "");
  const formEmail = String(formData.get("email") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired", email: formEmail };
  if (!ctx.workspace || ctx.workspace.role !== "owner") return { error: "forbidden", email: formEmail };
  if (!invitationId) return { error: "invite_not_found", email: formEmail };

  const supabase = await createClient();
  // Never trust the form for the recipient: always send to the address stored on the invitation.
  const { data: invitations } = await supabase.rpc("list_workspace_invitations", {
    p_workspace_id: ctx.workspace.id,
  });
  const invitation = ((invitations ?? []) as InvitationSummary[]).find((row) => row.id === invitationId);
  if (!invitation) return { error: "invite_not_found", email: formEmail };
  const email = invitation.email;
  if (isResendCoolingDown(invitation.expires_at)) return { error: "resend_cooldown", email };

  const token = newToken();
  const expiresAt = expiryIso();
  const { error } = await supabase.rpc("rotate_invitation_token", {
    p_invitation_id: invitationId,
    p_token_hash: hashToken(token),
    p_expires_at: expiresAt,
  });

  if (error) {
    const code = rpcErrorCode(error.message, {
      FORBIDDEN: "forbidden",
      NOT_FOUND: "invite_not_found",
      ALREADY_PENDING: "already_pending",
      INVALID_STATE: "invite_closed",
      INVALID_INPUT: "generic",
      UNAUTHENTICATED: "session_expired",
    });
    return { error: code, email };
  }

  const origin = await getOrigin();
  const inviteUrl = `${origin}/${locale}/invite/${token}`;

  try {
    const delivery = await sendInvitationEmail({
      to: email,
      workspaceName: ctx.workspace.name,
      inviterName: ctx.profile.displayName,
      url: inviteUrl,
      expiresAt: new Date(expiresAt),
    });
    revalidatePath(`/${locale}/members`);
    return {
      ok: true,
      mode: delivery.mode,
      email,
      inviteUrl: delivery.mode === "dev" ? inviteUrl : undefined,
    };
  } catch (err) {
    return { error: emailErrorCode(err), email };
  }
}

/** Owner-only: revoke a pending invitation. */
export async function revokeInvitationAction(_prev: MemberActionState, formData: FormData): Promise<MemberActionState> {
  const locale = localeFrom(formData);
  const invitationId = String(formData.get("invitationId") ?? "");
  const email = String(formData.get("email") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired", email };
  if (!ctx.workspace || ctx.workspace.role !== "owner") return { error: "forbidden", email };

  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_invitation", { p_invitation_id: invitationId });
  if (error) {
    const code = rpcErrorCode(error.message, {
      FORBIDDEN: "forbidden",
      NOT_FOUND: "invite_not_found",
      INVALID_STATE: "invite_closed",
      UNAUTHENTICATED: "session_expired",
    });
    return { error: code, email };
  }

  revalidatePath(`/${locale}/members`);
  return { ok: true, email };
}

/** Owner-only: remove a member (not the owner, not yourself). */
export async function removeMemberAction(_prev: MemberActionState, formData: FormData): Promise<MemberActionState> {
  const userId = String(formData.get("userId") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };
  if (!ctx.workspace || ctx.workspace.role !== "owner") return { error: "forbidden" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_workspace_member", {
    p_workspace_id: ctx.workspace.id,
    p_user_id: userId,
  });
  if (error) {
    const code = rpcErrorCode(error.message, {
      FORBIDDEN: "forbidden",
      NOT_FOUND: "member_not_found",
      INVALID_INPUT: "cannot_remove_owner",
      UNAUTHENTICATED: "session_expired",
    });
    return { error: code };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Signed-in invitee: accept an invitation (email must match the invited address). */
export async function acceptInvitationAction(_prev: MemberActionState, formData: FormData): Promise<MemberActionState> {
  const locale = localeFrom(formData);
  const token = String(formData.get("token") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) {
    const code = rpcErrorCode(error.message, {
      EXPIRED: "invite_expired",
      EMAIL_MISMATCH: "invite_email_mismatch",
      ALREADY_ACCEPTED: "invite_invalid",
      INVALID_STATE: "invite_closed",
      NOT_FOUND: "invite_invalid",
      ALREADY_IN_WORKSPACE: "already_in_workspace",
      UNAUTHENTICATED: "session_expired",
    });
    return { error: code };
  }

  revalidatePath("/", "layout");
  redirect(`/${locale}/board`);
}
