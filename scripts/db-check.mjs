// Stage 3 database checks: RLS isolation, RPC rules and "no access without a session".
// Uses real user sessions (publishable key) against the linked dev project. Creates and
// removes one temporary user + workspace. Usage: npm run db:check
import { createClient } from "@supabase/supabase-js";

import { loadEnv } from "./lib/env.mjs";

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = "taskflow-dev-123";

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function userClient(email, password = PASSWORD) {
  const client = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return { client, userId: data.user.id };
}

const anon = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });
const suffix = Date.now().toString(36);
const tempEmail = `isolation-${suffix}@taskflow.dev`;
let tempUserId = null;
let tempWorkspaceId = null;

try {
  // --- Seed sign-ins -------------------------------------------------------
  const owner = await userClient("raka@taskflow.dev");
  const member = await userClient("dimas@taskflow.dev");

  const { data: studio, error: studioError } = await owner.client
    .from("workspaces")
    .select("id, name")
    .eq("name", "Studio North")
    .single();
  if (studioError) throw studioError;

  // --- No session → no access ---------------------------------------------
  const anonSelect = await anon.from("workspaces").select("id");
  check("anon cannot read workspaces", anonSelect.error !== null || (anonSelect.data ?? []).length === 0, anonSelect.error?.message ?? "0 rows");

  const anonRpc = await anon.rpc("create_workspace", { p_name: "Anon Workspace" });
  check("anon cannot call create_workspace", !!anonRpc.error, anonRpc.error?.message);

  const anonCreate = await anon.from("workspaces").insert({ name: "Anon", created_by: owner.userId });
  check("anon cannot insert workspaces", !!anonCreate.error, anonCreate.error?.message);

  // --- Temporary second workspace -----------------------------------------
  const created = await admin.auth.admin.createUser({
    email: tempEmail,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: "Isolation Probe" },
  });
  if (created.error) throw created.error;
  tempUserId = created.data.user.id;

  const probe = await userClient(tempEmail);
  const rpc = await probe.client.rpc("create_workspace", { p_name: `Isolation Lab ${suffix}` });
  check("new user can create a workspace via RPC", !rpc.error && typeof rpc.data === "string", rpc.error?.message ?? rpc.data);
  tempWorkspaceId = rpc.data;

  const { data: probeProfile } = await probe.client.from("profiles").select("display_name, locale").eq("id", probe.userId).single();
  check("trigger created profile with display name", probeProfile?.display_name === "Isolation Probe" && probeProfile?.locale === "en", JSON.stringify(probeProfile));

  const probeMembership = await probe.client.from("workspace_members").select("workspace_id, role").eq("user_id", probe.userId);
  check("create_workspace made the caller owner", probeMembership.data?.length === 1 && probeMembership.data[0].role === "owner" && probeMembership.data[0].workspace_id === tempWorkspaceId);

  // --- Isolation between workspaces ---------------------------------------
  const probeWorkspaces = await probe.client.from("workspaces").select("id, name");
  check("probe sees only its own workspace", probeWorkspaces.data?.length === 1 && probeWorkspaces.data[0].id === tempWorkspaceId, JSON.stringify(probeWorkspaces.data));

  const probeStudio = await probe.client.from("workspaces").select("id").eq("id", studio.id);
  check("probe cannot read Studio North", (probeStudio.data ?? []).length === 0);

  const probeMembers = await probe.client.from("workspace_members").select("user_id, workspace_id");
  check("probe sees only members of its workspace", (probeMembers.data ?? []).length === 1 && probeMembers.data[0].workspace_id === tempWorkspaceId);

  const probeProfiles = await probe.client.from("profiles").select("id");
  const probeProfileIds = (probeProfiles.data ?? []).map((p) => p.id);
  check("probe sees only its own profile", probeProfileIds.length === 1 && probeProfileIds[0] === probe.userId);

  const ownerWorkspaces = await owner.client.from("workspaces").select("id");
  const ownerWsIds = (ownerWorkspaces.data ?? []).map((w) => w.id);
  check("owner sees Studio North only (not the probe workspace)", ownerWsIds.includes(studio.id) && !ownerWsIds.includes(tempWorkspaceId), `${ownerWsIds.length} rows`);

  const memberProfiles = await member.client.from("profiles").select("id");
  check("member sees profiles of their own workspace only", (memberProfiles.data ?? []).every((p) => p.id !== probe.userId) && (memberProfiles.data ?? []).length >= 4, `${(memberProfiles.data ?? []).length} rows`);

  // --- RPC permission rules ------------------------------------------------
  const secondTry = await probe.client.rpc("create_workspace", { p_name: "Second" });
  check("second create_workspace is rejected", !!secondTry.error && secondTry.error.message.includes("ALREADY_IN_WORKSPACE"), secondTry.error?.message);

  const probeRenameStudio = await probe.client.rpc("update_workspace", { p_workspace_id: studio.id, p_name: "Hijacked" });
  check("non-owner cannot rename Studio North", !!probeRenameStudio.error && probeRenameStudio.error.message.includes("FORBIDDEN"), probeRenameStudio.error?.message);

  const memberRename = await member.client.rpc("update_workspace", { p_workspace_id: studio.id, p_name: "Renamed by member" });
  check("member cannot rename the workspace (owner-only)", !!memberRename.error && memberRename.error.message.includes("FORBIDDEN"), memberRename.error?.message);

  const invalidName = await owner.client.rpc("update_workspace", { p_workspace_id: studio.id, p_name: "   " });
  check("owner rename validates the name", !!invalidName.error && invalidName.error.message.includes("INVALID_INPUT"), invalidName.error?.message);

  // --- No direct DML for authenticated users ------------------------------
  const directInsert = await owner.client.from("workspaces").insert({ name: "Direct Insert", created_by: owner.userId });
  check("authenticated cannot insert workspaces directly", !!directInsert.error, directInsert.error?.message);

  const directUpdate = await owner.client.from("workspaces").update({ name: "Direct Update" }).eq("id", studio.id).select("id");
  check("authenticated cannot update workspaces directly", !!directUpdate.error || (directUpdate.data ?? []).length === 0, directUpdate.error?.message ?? "0 rows changed");

  const directProfileUpdate = await member.client.from("profiles").update({ display_name: "Hacked" }).eq("id", member.userId).select("id");
  check("authenticated cannot update profiles directly", !!directProfileUpdate.error || (directProfileUpdate.data ?? []).length === 0, directProfileUpdate.error?.message ?? "0 rows changed");

  const directMemberDelete = await member.client.from("workspace_members").delete().eq("user_id", member.userId).select("user_id");
  check("authenticated cannot delete memberships directly", !!directMemberDelete.error || (directMemberDelete.data ?? []).length === 0, directMemberDelete.error?.message ?? "0 rows changed");

  // --- Profile update through the RPC -------------------------------------
  const ownUpdate = await member.client.rpc("update_my_profile", { p_display_name: "Dimas Putra", p_locale: "id" });
  check("member can update own profile via RPC", !ownUpdate.error, ownUpdate.error?.message);
  const resetLocale = await member.client.rpc("update_my_profile", { p_display_name: "Dimas Putra", p_locale: "en" });
  check("locale can be reset via RPC", !resetLocale.error, resetLocale.error?.message);
} catch (err) {
  check("unexpected error", false, err.message ?? String(err));
} finally {
  // --- Cleanup -------------------------------------------------------------
  if (tempWorkspaceId) await admin.from("workspaces").delete().eq("id", tempWorkspaceId);
  if (tempUserId) await admin.auth.admin.deleteUser(tempUserId);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
