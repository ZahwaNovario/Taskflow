// Stage 4 database checks: invitations, member directory and member removal rules.
// Runs against the linked dev project with real user sessions. Creates and removes temporary users/workspaces.
// Usage: node scripts/db-check-members.mjs
import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

import { loadEnv } from "./lib/env.mjs";

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = "taskflow-dev-123";

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const anon = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

const hash = (token) => createHash("sha256").update(token, "utf8").digest("hex");
const newToken = () => randomBytes(32).toString("base64url");
const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function makeUser(email, displayName) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error) throw error;
  return data.user.id;
}

async function signIn(email) {
  const client = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return { client, userId: data.user.id };
}

const suffix = Date.now().toString(36);
const emails = {
  owner: `inv-owner-${suffix}@taskflow.dev`,
  member: `inv-member-${suffix}@taskflow.dev`,
  invitee: `inv-invitee-${suffix}@taskflow.dev`,
  other: `inv-other-${suffix}@taskflow.dev`,
  elsewhere: `inv-elsewhere-${suffix}@taskflow.dev`,
};
const createdUserIds = [];
const createdWorkspaceIds = [];

try {
  for (const [key, email] of Object.entries(emails)) {
    createdUserIds.push(await makeUser(email, `Probe ${key}`));
  }

  const owner = await signIn(emails.owner);
  const member = await signIn(emails.member);
  const invitee = await signIn(emails.invitee);
  const other = await signIn(emails.other);
  const elsewhere = await signIn(emails.elsewhere);

  const created = await owner.client.rpc("create_workspace", { p_name: `Invite Lab ${suffix}` });
  if (created.error) throw created.error;
  const wsId = created.data;
  createdWorkspaceIds.push(wsId);

  // Add "member" directly (service role) as a second existing member.
  const addMember = await admin.from("workspace_members").insert({ workspace_id: wsId, user_id: member.userId, role: "member", invited_by: owner.userId });
  if (addMember.error) throw addMember.error;

  // --- Invitation creation rules -------------------------------------------
  const token1 = newToken();
  const badMemberInvite = await member.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.invitee, p_token_hash: hash(token1), p_expires_at: inDays(7) });
  check("member cannot create invitations", !!badMemberInvite.error && badMemberInvite.error.message.includes("FORBIDDEN"), badMemberInvite.error?.message);

  const badEmail = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: "not-an-email", p_token_hash: hash(newToken()), p_expires_at: inDays(7) });
  check("invalid email is rejected", !!badEmail.error && badEmail.error.message.includes("INVALID_INPUT"), badEmail.error?.message);

  const existing = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.member, p_token_hash: hash(newToken()), p_expires_at: inDays(7) });
  check("cannot invite an existing member", !!existing.error && existing.error.message.includes("ALREADY_MEMBER"), existing.error?.message);

  const tooLong = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.invitee, p_token_hash: hash(newToken()), p_expires_at: inDays(31) });
  check("expiry beyond 30 days is rejected", !!tooLong.error && tooLong.error.message.includes("INVALID_INPUT"), tooLong.error?.message);

  const badHash = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.invitee, p_token_hash: "abc", p_expires_at: inDays(7) });
  check("malformed token hash is rejected", !!badHash.error && badHash.error.message.includes("INVALID_INPUT"), badHash.error?.message);

  const invite1 = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.invitee.toUpperCase(), p_token_hash: hash(token1), p_expires_at: inDays(7) });
  check("owner can invite (email stored lowercase)", !invite1.error && typeof invite1.data === "string", invite1.error?.message ?? invite1.data);
  const invitationId = invite1.data;

  const duplicate = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.invitee, p_token_hash: hash(newToken()), p_expires_at: inDays(7) });
  check("duplicate pending invitation is rejected", !!duplicate.error && duplicate.error.message.includes("ALREADY_PENDING"), duplicate.error?.message);

  // --- Table is not directly readable --------------------------------------
  const directInviteRead = await owner.client.from("workspace_invitations").select("id");
  check("authenticated cannot read workspace_invitations directly", !!directInviteRead.error, directInviteRead.error?.message);
  const anonInviteRead = await anon.from("workspace_invitations").select("id");
  check("anon cannot read workspace_invitations", !!anonInviteRead.error, anonInviteRead.error?.message);

  // --- Preview (anon RPC) ---------------------------------------------------
  const preview = await anon.rpc("get_invitation_preview", { p_token: token1 });
  const previewRow = Array.isArray(preview.data) ? preview.data[0] : preview.data;
  check("anon can preview an invitation by token", !preview.error && previewRow?.email === emails.invitee && previewRow?.status === "pending" && previewRow?.workspace_name === `Invite Lab ${suffix}`, JSON.stringify(previewRow));
  check("preview never exposes the token hash", !previewRow || !("token_hash" in previewRow));
  const previewBad = await anon.rpc("get_invitation_preview", { p_token: "x".repeat(40) });
  check("unknown token preview returns NOT_FOUND", !!previewBad.error && previewBad.error.message.includes("NOT_FOUND"), previewBad.error?.message);

  // --- Member directory ----------------------------------------------------
  const ownerMembers = await owner.client.rpc("get_workspace_members", { p_workspace_id: wsId });
  const ownerRows = ownerMembers.data ?? [];
  check("owner sees emails for every member", ownerRows.length === 2 && ownerRows.every((r) => r.email && r.email.includes("@")), JSON.stringify(ownerRows.map((r) => [r.display_name, r.email])));
  const memberMembers = await member.client.rpc("get_workspace_members", { p_workspace_id: wsId });
  const memberRows = memberMembers.data ?? [];
  const ownRow = memberRows.find((r) => r.user_id === member.userId);
  const otherRow = memberRows.find((r) => r.user_id === owner.userId);
  check("member sees own email but not other emails", ownRow?.email === emails.member && otherRow?.email === null, JSON.stringify(memberRows.map((r) => [r.display_name, r.email])));
  const outsiderMembers = await other.client.rpc("get_workspace_members", { p_workspace_id: wsId });
  check("non-member cannot read the member directory", !!outsiderMembers.error && outsiderMembers.error.message.includes("FORBIDDEN"), outsiderMembers.error?.message);

  // --- Listing invitations (owner only) ------------------------------------
  const memberList = await member.client.rpc("list_workspace_invitations", { p_workspace_id: wsId });
  check("member cannot list invitations", !!memberList.error && memberList.error.message.includes("FORBIDDEN"), memberList.error?.message);
  const ownerList = await owner.client.rpc("list_workspace_invitations", { p_workspace_id: wsId });
  const listRows = ownerList.data ?? [];
  check("owner lists pending invitations without token hash", !ownerList.error && listRows.length === 1 && listRows[0].email === emails.invitee && !("token_hash" in listRows[0]), JSON.stringify(listRows.map((r) => [r.email, r.status])));

  // --- PERM-28: a pending invitation grants no access before it is accepted --------
  const pendingWorkspaces = await invitee.client.from("workspaces").select("id");
  const pendingMemberships = await invitee.client.from("workspace_members").select("user_id");
  const pendingTasks = await invitee.client.from("tasks").select("id");
  check(
    "PERM-28 pending invitation grants no workspace, membership or task read access",
    (pendingWorkspaces.data ?? []).length === 0 && (pendingMemberships.data ?? []).length === 0 && (pendingTasks.data ?? []).length === 0,
    `${pendingWorkspaces.data?.length}/${pendingMemberships.data?.length}/${pendingTasks.data?.length} rows`,
  );
  const pendingDirectory = await invitee.client.rpc("get_workspace_members", { p_workspace_id: wsId });
  const pendingCreate = await invitee.client.rpc("create_task", { p_title: "Not allowed yet" });
  check(
    "PERM-28 pending invitee is denied the member directory and task creation",
    !!pendingDirectory.error && pendingDirectory.error.message.includes("FORBIDDEN") && !!pendingCreate.error && pendingCreate.error.message.includes("NOT_IN_WORKSPACE"),
    `${pendingDirectory.error?.message} / ${pendingCreate.error?.message}`,
  );

  // --- Accept rules --------------------------------------------------------
  const wrongEmail = await other.client.rpc("accept_invitation", { p_token: token1 });
  check("invitee email must match the signed-in account", !!wrongEmail.error && wrongEmail.error.message.includes("EMAIL_MISMATCH"), wrongEmail.error?.message);

  // Rotation invalidates the old token (resend flow).
  const rotateByMember = await member.client.rpc("rotate_invitation_token", { p_invitation_id: invitationId, p_token_hash: hash(newToken()), p_expires_at: inDays(7) });
  check("member cannot rotate an invitation token", !!rotateByMember.error && rotateByMember.error.message.includes("FORBIDDEN"), rotateByMember.error?.message);

  const token2 = newToken();
  const rotateByOwner = await owner.client.rpc("rotate_invitation_token", { p_invitation_id: invitationId, p_token_hash: hash(token2), p_expires_at: inDays(7) });
  check("owner can rotate (resend) an invitation", !rotateByOwner.error, rotateByOwner.error?.message);
  const oldToken = await anon.rpc("get_invitation_preview", { p_token: token1 });
  check("previous token stops working after rotation", !!oldToken.error, oldToken.error?.message ?? "no error");

  // Revoke flow.
  const revokeByMember = await member.client.rpc("revoke_invitation", { p_invitation_id: invitationId });
  check("member cannot revoke an invitation", !!revokeByMember.error && revokeByMember.error.message.includes("FORBIDDEN"), revokeByMember.error?.message);
  const revokeByOwner = await owner.client.rpc("revoke_invitation", { p_invitation_id: invitationId });
  check("owner can revoke a pending invitation", !revokeByOwner.error, revokeByOwner.error?.message);
  const acceptRevoked = await invitee.client.rpc("accept_invitation", { p_token: token2 });
  check("revoked invitation cannot be accepted", !!acceptRevoked.error && acceptRevoked.error.message.includes("INVALID_STATE"), acceptRevoked.error?.message);
  const afterRevoke = await owner.client.rpc("list_workspace_invitations", { p_workspace_id: wsId });
  check("revoked invitation leaves the pending list", (afterRevoke.data ?? []).length === 0, `${(afterRevoke.data ?? []).length} rows`);

  // --- Expired invitations -------------------------------------------------
  const tokenExpired = newToken();
  const shortInvite = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.other, p_token_hash: hash(tokenExpired), p_expires_at: new Date(Date.now() + 2500).toISOString() });
  check("owner can create a short-lived invitation", !shortInvite.error, shortInvite.error?.message);
  await sleep(3200);
  const previewExpired = await anon.rpc("get_invitation_preview", { p_token: tokenExpired });
  const expiredRow = Array.isArray(previewExpired.data) ? previewExpired.data[0] : previewExpired.data;
  check("preview reports an overdue pending invitation as expired", expiredRow?.status === "expired", JSON.stringify(expiredRow?.status));
  const acceptExpired = await other.client.rpc("accept_invitation", { p_token: tokenExpired });
  check("expired invitation cannot be accepted", !!acceptExpired.error && acceptExpired.error.message.includes("EXPIRED"), acceptExpired.error?.message);
  const revokeExpired = await owner.client.rpc("revoke_invitation", { p_invitation_id: shortInvite.data });
  check("expired invitation cannot be revoked", !!revokeExpired.error && revokeExpired.error.message.includes("INVALID_STATE"), revokeExpired.error?.message);
  const token3 = newToken();
  const rotateExpired = await owner.client.rpc("rotate_invitation_token", { p_invitation_id: shortInvite.data, p_token_hash: hash(token3), p_expires_at: inDays(7) });
  check("expired invitation can be re-sent (rotated back to pending)", !rotateExpired.error, rotateExpired.error?.message);

  // --- Accept a fresh invitation ------------------------------------------
  const token4 = newToken();
  const invite4 = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.invitee, p_token_hash: hash(token4), p_expires_at: inDays(7) });
  check("owner can re-invite after the earlier invitation was revoked", !invite4.error, invite4.error?.message);
  const accepted = await invitee.client.rpc("accept_invitation", { p_token: token4 });
  check("invitee can accept and joins the workspace", !accepted.error && accepted.data === wsId, accepted.error?.message ?? String(accepted.data));
  const joined = await invitee.client.from("workspace_members").select("role, workspace_id").eq("user_id", invitee.userId);
  check("accepted invitee is a member", joined.data?.length === 1 && joined.data[0].role === "member" && joined.data[0].workspace_id === wsId, JSON.stringify(joined.data));
  const acceptAgain = await invitee.client.rpc("accept_invitation", { p_token: token4 });
  check("accepted invitation cannot be used twice", !!acceptAgain.error && (acceptAgain.error.message.includes("ALREADY_ACCEPTED") || acceptAgain.error.message.includes("ALREADY_IN_WORKSPACE")), acceptAgain.error?.message);

  // A user who already belongs to another workspace cannot accept.
  const otherWs = await elsewhere.client.rpc("create_workspace", { p_name: `Elsewhere ${suffix}` });
  if (otherWs.error) throw otherWs.error;
  createdWorkspaceIds.push(otherWs.data);
  const tokenElsewhere = newToken();
  const inviteElsewhere = await owner.client.rpc("create_invitation", { p_workspace_id: wsId, p_email: emails.elsewhere, p_token_hash: hash(tokenElsewhere), p_expires_at: inDays(7) });
  if (inviteElsewhere.error) throw inviteElsewhere.error;
  const acceptElsewhere = await elsewhere.client.rpc("accept_invitation", { p_token: tokenElsewhere });
  check("account already in another workspace is rejected", !!acceptElsewhere.error && acceptElsewhere.error.message.includes("ALREADY_IN_WORKSPACE"), acceptElsewhere.error?.message);

  // --- Remove member -------------------------------------------------------
  const removeByMember = await member.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: invitee.userId });
  check("member cannot remove another member", !!removeByMember.error && removeByMember.error.message.includes("FORBIDDEN"), removeByMember.error?.message);
  const removeSelf = await owner.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: owner.userId });
  check("owner cannot remove themselves", !!removeSelf.error && removeSelf.error.message.includes("INVALID_INPUT"), removeSelf.error?.message);
  const removeByOutsider = await other.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: invitee.userId });
  check("non-owner cannot remove members", !!removeByOutsider.error && removeByOutsider.error.message.includes("FORBIDDEN"), removeByOutsider.error?.message);
  const removeMissing = await owner.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: other.userId });
  check("removing a non-member returns NOT_FOUND", !!removeMissing.error && removeMissing.error.message.includes("NOT_FOUND"), removeMissing.error?.message);
  const removeOk = await owner.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: invitee.userId });
  check("owner can remove a member", !removeOk.error, removeOk.error?.message);

  // Removed member loses access immediately (RLS + RPC).
  const removedWorkspaces = await invitee.client.from("workspaces").select("id");
  check("removed member can no longer read the workspace", (removedWorkspaces.data ?? []).length === 0, `${(removedWorkspaces.data ?? []).length} rows`);
  const removedMembers = await invitee.client.from("workspace_members").select("user_id");
  check("removed member can no longer read memberships", (removedMembers.data ?? []).length === 0, `${(removedMembers.data ?? []).length} rows`);
  const removedDirectory = await invitee.client.rpc("get_workspace_members", { p_workspace_id: wsId });
  check("removed member is denied the member directory", !!removedDirectory.error && removedDirectory.error.message.includes("FORBIDDEN"), removedDirectory.error?.message);
  const removedUpdate = await invitee.client.rpc("update_my_profile", { p_display_name: "Probe invitee", p_locale: "en" });
  check("removed member keeps control of their own profile", !removedUpdate.error, removedUpdate.error?.message);
  const freshWorkspace = await invitee.client.rpc("create_workspace", { p_name: `Second Chance ${suffix}` });
  check("removed member can create a new workspace", !freshWorkspace.error && typeof freshWorkspace.data === "string", freshWorkspace.error?.message ?? freshWorkspace.data);
  if (typeof freshWorkspace.data === "string") createdWorkspaceIds.push(freshWorkspace.data);
} catch (err) {
  check("unexpected error", false, err.message ?? String(err));
} finally {
  for (const wsId of createdWorkspaceIds) await admin.from("workspaces").delete().eq("id", wsId);
  for (const userId of createdUserIds) await admin.auth.admin.deleteUser(userId);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
