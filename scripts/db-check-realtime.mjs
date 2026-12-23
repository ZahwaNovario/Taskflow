// Stage 7 realtime checks (PERM-39): Supabase Realtime Postgres Changes on public.tasks.
// Verifies that a member receives task INSERT/UPDATE events for their workspace, that events
// stop after the member is removed (RLS on tasks), and that outsiders receive nothing.
// Creates and removes temporary users/workspace. Usage: node scripts/db-check-realtime.mjs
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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(predicate, timeoutMs) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (predicate()) return true;
    await sleep(100);
  }
  return predicate();
}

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
  const client = createClient(url, publishable, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { params: { eventsPerSecond: 20 } },
  });
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return client;
}

function collectEvents(client, wsId, events) {
  return new Promise((resolve, reject) => {
    const channel = client
      .channel(`check-${wsId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${wsId}` },
        (payload) => {
          events.push(payload);
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") resolve(channel);
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") reject(new Error(`channel ${status}`));
      });
    setTimeout(() => reject(new Error("channel subscribe timeout")), 15000);
  });
}

const suffix = Date.now().toString(36);
const emails = {
  owner: `rt-owner-${suffix}@taskflow.dev`,
  member: `rt-member-${suffix}@taskflow.dev`,
  outsider: `rt-outsider-${suffix}@taskflow.dev`,
};
const createdUserIds = [];
const createdWorkspaceIds = [];
const channels = [];

try {
  for (const [key, email] of Object.entries(emails)) {
    createdUserIds.push(await makeUser(email, `Realtime ${key}`));
  }
  const owner = await signIn(emails.owner);
  const member = await signIn(emails.member);
  const outsider = await signIn(emails.outsider);

  const wsRes = await owner.rpc("create_workspace", { p_name: `Realtime Lab ${suffix}` });
  if (wsRes.error) throw wsRes.error;
  const wsId = wsRes.data;
  createdWorkspaceIds.push(wsId);

  const { data: users } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const memberId = users.users.find((u) => u.email === emails.member).id;
  const added = await admin.from("workspace_members").insert({ workspace_id: wsId, user_id: memberId, role: "member" });
  if (added.error) throw added.error;

  const memberEvents = [];
  const outsiderEvents = [];
  const memberChannel = await collectEvents(member, wsId, memberEvents);
  channels.push({ client: member, channel: memberChannel });
  const outsiderChannel = await collectEvents(outsider, wsId, outsiderEvents);
  channels.push({ client: outsider, channel: outsiderChannel });
  check("member + outsider realtime channels subscribe", true, `workspace ${wsId}`);
  // Postgres Changes authorization for RLS is attached shortly after SUBSCRIBED; give it a beat.
  await sleep(1500);

  // 1. INSERT is delivered to the member.
  const created = await owner.rpc("create_task", { p_title: "Realtime task", p_description: "first" });
  if (created.error) throw created.error;
  const task = created.data;
  const gotInsert = await waitFor(
    () => memberEvents.some((e) => e.eventType === "INSERT" && e.new?.id === task.id),
    8000,
  );
  check("member receives INSERT event from another session", gotInsert, `events=${memberEvents.length}`);

  // 2. UPDATE is delivered to the member.
  const updated = await owner.rpc("update_task", { p_task_id: task.id, p_patch: { title: "Realtime task v2", status: "in_progress" } });
  if (updated.error) throw updated.error;
  const gotUpdate = await waitFor(
    () => memberEvents.some((e) => e.eventType === "UPDATE" && e.new?.id === task.id && e.new?.title === "Realtime task v2"),
    8000,
  );
  check("member receives UPDATE event with the new values", gotUpdate, `events=${memberEvents.length}`);

  // 3. Moving a task to Trash is invisible to the member (RLS hides trashed tasks).
  const beforeTrash = memberEvents.length;
  const trashed = await owner.rpc("delete_task", { p_task_id: task.id });
  if (trashed.error) throw trashed.error;
  await sleep(3000);
  const trashLeak = memberEvents.slice(beforeTrash).some((e) => e.new?.id === task.id || e.old?.id === task.id);
  check("member receives no realtime event when a task moves to Trash (RLS)", !trashLeak, `events after trash=${memberEvents.length - beforeTrash}`);

  // 4. An outsider (not a workspace member) receives nothing.
  const outsiderSawTask = outsiderEvents.some((e) => e.new?.id === task.id || e.old?.id === task.id);
  check("non-member receives no task events (RLS)", !outsiderSawTask, `outsider events=${outsiderEvents.length}`);

  // 5. After removal from the workspace, the member stops receiving events (PERM-39).
  const removed = await owner.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: memberId });
  if (removed.error) throw removed.error;
  await sleep(1500);
  const before = memberEvents.length;
  const second = await owner.rpc("create_task", { p_title: "After removal", p_description: "" });
  if (second.error) throw second.error;
  const task2 = second.data;
  await sleep(4000);
  const leaked = memberEvents.slice(before).some((e) => e.new?.id === task2.id || e.old?.id === task2.id);
  check("removed member stops receiving new task events (PERM-39)", !leaked, `events after removal=${memberEvents.length - before}`);

  // 6. RLS read check for the removed member.
  const rows = await member.from("tasks").select("id").eq("id", task2.id);
  check("removed member cannot read tasks over REST anymore", (rows.data ?? []).length === 0, `${rows.data?.length} rows`);
} catch (err) {
  check("unexpected error", false, err?.message ?? String(err));
} finally {
  for (const { client, channel } of channels) {
    try {
      await client.removeChannel(channel);
    } catch {
      // best effort
    }
  }
  for (const wsId of createdWorkspaceIds) await admin.from("workspaces").delete().eq("id", wsId);
  for (const userId of createdUserIds) await admin.auth.admin.deleteUser(userId);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
