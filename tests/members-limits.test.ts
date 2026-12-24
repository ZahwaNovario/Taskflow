import { describe, expect, it } from "vitest";

import {
  countPendingInvitations,
  INVITE_TTL_MS,
  isResendCoolingDown,
  MAX_PENDING_INVITATIONS,
  RESEND_COOLDOWN_MS,
  type InvitationSummary,
} from "../src/lib/members/limits";

const now = new Date("2026-12-24T10:00:00.000Z");
const future = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
const past = new Date(now.getTime() - 60 * 60 * 1000).toISOString();

function row(overrides: Partial<InvitationSummary>): InvitationSummary {
  return { id: "inv-1", email: "teammate@example.com", status: "pending", expires_at: future, ...overrides };
}

describe("invitation abuse guards", () => {
  it("counts only pending invitations that have not expired yet", () => {
    const rows = [
      row({ id: "a" }),
      row({ id: "b" }),
      row({ id: "c", status: "expired" }),
      row({ id: "d", expires_at: past }),
      row({ id: "e", status: "revoked" }),
    ];
    expect(countPendingInvitations(rows, now)).toBe(2);
  });

  it("reaches the pending invitation cap at MAX_PENDING_INVITATIONS", () => {
    const rows = Array.from({ length: MAX_PENDING_INVITATIONS }, (_, index) => row({ id: `inv-${index}` }));
    expect(countPendingInvitations(rows, now)).toBe(MAX_PENDING_INVITATIONS);
    expect(countPendingInvitations(rows.slice(1), now)).toBeLessThan(MAX_PENDING_INVITATIONS);
  });

  it("blocks resend inside the cooldown window and allows it afterwards", () => {
    const justSent = new Date(now.getTime() + INVITE_TTL_MS - 10_000).toISOString();
    const sentEarlier = new Date(now.getTime() + INVITE_TTL_MS - RESEND_COOLDOWN_MS - 1_000).toISOString();
    expect(isResendCoolingDown(justSent, now)).toBe(true);
    expect(isResendCoolingDown(sentEarlier, now)).toBe(false);
  });

  it("does not block an expired invitation waiting to be resent", () => {
    const oldExpiry = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    expect(isResendCoolingDown(oldExpiry, now)).toBe(false);
    expect(isResendCoolingDown("not-a-date", now)).toBe(false);
  });
});
