/**
 * Abuse guards for workspace invitations (server-side, enforced in the server actions).
 * No schema change is needed: pending rows and the last send time come from
 * `list_workspace_invitations` (expiry is always last-send + INVITE_TTL_MS).
 */
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Maximum pending invitations per workspace (owner can revoke or wait for expiry). */
export const MAX_PENDING_INVITATIONS = 20;

/** Minimum delay between two sends for the same invitation (resend cooldown). */
export const RESEND_COOLDOWN_MS = 60 * 1000;

export type InvitationSummary = {
  id: string;
  email: string;
  status: string;
  expires_at: string;
};

export function countPendingInvitations(rows: InvitationSummary[], now: Date = new Date()): number {
  return rows.filter(
    (row) => row.status === "pending" && new Date(row.expires_at).getTime() > now.getTime(),
  ).length;
}

/**
 * The rotate RPC always sets expiry to send time + INVITE_TTL_MS, so the last send time
 * can be derived without an extra column.
 */
export function isResendCoolingDown(expiresAt: string, now: Date = new Date()): boolean {
  const lastSentAt = new Date(expiresAt).getTime() - INVITE_TTL_MS;
  if (!Number.isFinite(lastSentAt)) return false;
  const elapsed = now.getTime() - lastSentAt;
  return elapsed >= 0 && elapsed < RESEND_COOLDOWN_MS;
}
