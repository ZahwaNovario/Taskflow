// Development-only seed for the Taskflow dev project.
// Creates confirmed dev users, the "Studio North" workspace and its memberships.
// Never run against production data. Usage: npm run seed:dev
import { createClient } from "@supabase/supabase-js";

import { loadEnv } from "./lib/env.mjs";

const env = loadEnv();
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEV_PASSWORD = "taskflow-dev-123";
const DEV_USERS = [
  { email: "raka@taskflow.dev", displayName: "Raka Wijaya", role: "owner" },
  { email: "maya@taskflow.dev", displayName: "Maya Kusuma", role: "member" },
  { email: "dimas@taskflow.dev", displayName: "Dimas Putra", role: "member" },
  { email: "sari@taskflow.dev", displayName: "Sari Wulandari", role: "member" },
  { email: "theo@taskflow.dev", displayName: "Theo Hartanto", role: "member" },
];
const WORKSPACE_NAME = "Studio North";

async function findUserByEmail(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) return found;
    if (data.users.length < 200) break;
  }
  return null;
}

async function ensureUser({ email, displayName }) {
  const existing = await findUserByEmail(email);
  if (existing) return { id: existing.id, created: false };
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: DEV_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error) throw error;
  return { id: data.user.id, created: true };
}

async function main() {
  const ids = {};
  for (const user of DEV_USERS) {
    const res = await ensureUser(user);
    ids[user.email] = res.id;
    console.log(`${res.created ? "created" : "exists "} user ${user.email}`);
  }

  const ownerId = ids["raka@taskflow.dev"];

  const { data: existingWorkspace, error: wsError } = await admin
    .from("workspaces")
    .select("id, name")
    .eq("created_by", ownerId)
    .eq("name", WORKSPACE_NAME)
    .maybeSingle();
  if (wsError) throw wsError;

  let workspaceId = existingWorkspace?.id;
  if (!workspaceId) {
    const { data, error } = await admin
      .from("workspaces")
      .insert({ name: WORKSPACE_NAME, created_by: ownerId })
      .select("id")
      .single();
    if (error) throw error;
    workspaceId = data.id;
    console.log(`created workspace "${WORKSPACE_NAME}"`);
  } else {
    console.log(`exists  workspace "${WORKSPACE_NAME}"`);
  }

  const { data: existingMembers, error: memError } = await admin
    .from("workspace_members")
    .select("user_id, role")
    .eq("workspace_id", workspaceId);
  if (memError) throw memError;
  const memberIds = new Set((existingMembers ?? []).map((m) => m.user_id));

  for (const user of DEV_USERS) {
    const userId = ids[user.email];
    if (memberIds.has(userId)) continue;
    const { error } = await admin
      .from("workspace_members")
      .insert({ workspace_id: workspaceId, user_id: userId, role: user.role });
    if (error) throw error;
    console.log(`added   ${user.email} as ${user.role}`);
  }

  const { data: profiles, error: profError } = await admin
    .from("profiles")
    .select("display_name, locale")
    .in("id", Object.values(ids));
  if (profError) throw profError;

  console.log(`\nSeed done: workspace ${workspaceId}, ${profiles.length} profiles.`);
  console.log(`Dev sign-in: raka@taskflow.dev / ${DEV_PASSWORD} (owner) — same password for maya/dimas/sari/theo@taskflow.dev`);
}

main().catch((err) => {
  console.error("Seed failed:", err.message ?? err);
  process.exit(1);
});
