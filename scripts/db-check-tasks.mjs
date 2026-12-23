// Stage 5 database checks: tasks, RBAC, activity log, Trash, and member-removal unassign.
// Covers docs/permissions.md PERM-01..27 (task/trash/membership), PERM-36..37, PERM-40.
// Runs against the linked dev project with real user sessions. Cleans up its temporary data.
// Usage: node scripts/db-check-tasks.mjs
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

const hasCode = (res, code) => !!res.error && String(res.error.message).includes(code);
const errText = (res) => res.error?.message ?? "no error";
const hash = (token) => createHash("sha256").update(token, "utf8").digest("hex");
const newToken = () => randomBytes(32).toString("base64url");
const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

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

async function acts(taskId) {
  const { data, error } = await admin
    .from("task_activities")
    .select("id, actor_id, action, metadata")
    .eq("task_id", taskId)
    .order("id", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

const suffix = Date.now().toString(36);
const emails = {
  owner: `task-owner-${suffix}@taskflow.dev`,
  creator: `task-creator-${suffix}@taskflow.dev`,
  assignee: `task-assignee-${suffix}@taskflow.dev`,
  other: `task-other-${suffix}@taskflow.dev`,
  outsider: `task-outsider-${suffix}@taskflow.dev`,
  nowhere: `task-nowhere-${suffix}@taskflow.dev`,
};
const createdUserIds = [];
const createdWorkspaceIds = [];

try {
  for (const [key, email] of Object.entries(emails)) {
    createdUserIds.push(await makeUser(email, `Probe ${key}`));
  }

  const owner = await signIn(emails.owner);
  const creator = await signIn(emails.creator);
  const assignee = await signIn(emails.assignee);
  const other = await signIn(emails.other);
  const outsider = await signIn(emails.outsider);
  const nowhere = await signIn(emails.nowhere);

  const createdWs = await owner.client.rpc("create_workspace", { p_name: `Tasks Lab ${suffix}` });
  if (createdWs.error) throw createdWs.error;
  const wsId = createdWs.data;
  createdWorkspaceIds.push(wsId);

  for (const u of [creator, assignee, other]) {
    const added = await admin
      .from("workspace_members")
      .insert({ workspace_id: wsId, user_id: u.userId, role: "member", invited_by: owner.userId });
    if (added.error) throw added.error;
  }

  const otherWs = await outsider.client.rpc("create_workspace", { p_name: `Outside Lab ${suffix}` });
  if (otherWs.error) throw otherWs.error;
  const otherWsId = otherWs.data;
  createdWorkspaceIds.push(otherWsId);

  // =========================================================================
  // A. Create (PERM-01, PERM-02, PERM-14, validation)
  // =========================================================================
  const a1Res = await owner.client.rpc("create_task", {
    p_title: "  Owner kickoff  ",
    p_description: "Agenda",
    p_status: "todo",
    p_priority: "high",
    p_due_date: "2026-12-31",
  });
  const a1 = a1Res.data;
  check(
    "PERM-01 owner can create a task (title trimmed, created_by/updated_by = owner)",
    !a1Res.error &&
      a1?.title === "Owner kickoff" &&
      a1?.created_by === owner.userId &&
      a1?.updated_by === owner.userId &&
      a1?.workspace_id === wsId &&
      a1?.priority === "high" &&
      a1?.status === "todo" &&
      a1?.due_date === "2026-12-31" &&
      a1?.assignee_id === null &&
      a1?.deleted_at === null,
    errText(a1Res),
  );
  const a1Acts = await acts(a1.id);
  check(
    "PERM-01 task_created activity is written with metadata.title",
    a1Acts.length === 1 &&
      a1Acts[0].action === "task_created" &&
      a1Acts[0].actor_id === owner.userId &&
      a1Acts[0].metadata?.title === "Owner kickoff",
    JSON.stringify(a1Acts),
  );

  const a2Res = await creator.client.rpc("create_task", {
    p_title: "Creator task",
    p_description: "",
    p_status: "todo",
    p_priority: "medium",
    p_assignee_id: assignee.userId,
  });
  const a2 = a2Res.data;
  check("PERM-02 member can create a task (created_by = member)", !a2Res.error && a2?.created_by === creator.userId, errText(a2Res));
  const a2Acts = await acts(a2.id);
  check(
    "create with assignee writes task_created + assignee_changed (from null)",
    a2Acts.length === 2 &&
      a2Acts[0].action === "task_created" &&
      a2Acts[1].action === "assignee_changed" &&
      a2Acts[1].metadata?.from_user_id === null &&
      a2Acts[1].metadata?.to_user_id === assignee.userId,
    JSON.stringify(a2Acts.map((a) => a.action)),
  );

  const badAssignee = await creator.client.rpc("create_task", { p_title: "Bad assignee", p_assignee_id: outsider.userId });
  check("PERM-14 cannot assign to a non-member of the workspace", hasCode(badAssignee, "INVALID_ASSIGNEE"), errText(badAssignee));
  const badAssignee2 = await creator.client.rpc("create_task", { p_title: "Bad assignee 2", p_assignee_id: "00000000-0000-4000-8000-000000000000" });
  check("PERM-14 unknown uuid assignee is rejected", hasCode(badAssignee2, "INVALID_ASSIGNEE"), errText(badAssignee2));

  const blankTitle = await owner.client.rpc("create_task", { p_title: "   " });
  check("create_task rejects a blank title", hasCode(blankTitle, "INVALID_INPUT"), errText(blankTitle));
  const longTitle = await owner.client.rpc("create_task", { p_title: "x".repeat(121) });
  check("create_task rejects a title longer than 120 chars", hasCode(longTitle, "INVALID_INPUT"), errText(longTitle));
  const longDesc = await owner.client.rpc("create_task", { p_title: "Ok", p_description: "x".repeat(5001) });
  check("create_task rejects a description longer than 5000 chars", hasCode(longDesc, "INVALID_INPUT"), errText(longDesc));

  const newcomerCreate = await nowhere.client.rpc("create_task", { p_title: "Nowhere" });
  check("user without a workspace cannot create tasks", hasCode(newcomerCreate, "NOT_IN_WORKSPACE"), errText(newcomerCreate));
  const anonCreate = await anon.rpc("create_task", { p_title: "Anon" });
  check("anon cannot call task RPCs", !!anonCreate.error, errText(anonCreate));

  // =========================================================================
  // B. Edit rights: creator (PERM-03, PERM-15, validation)
  // =========================================================================
  const t1Res = await creator.client.rpc("create_task", {
    p_title: "Edit me",
    p_description: "initial",
    p_status: "todo",
    p_priority: "low",
    p_due_date: "2026-12-30",
  });
  if (t1Res.error) throw t1Res.error;
  const t1 = t1Res.data;

  const edit1 = await creator.client.rpc("update_task", {
    p_task_id: t1.id,
    p_patch: {
      title: "Edited by creator",
      description: "new desc",
      status: "in_progress",
      priority: "high",
      due_date: "2027-01-15",
    },
  });
  check(
    "PERM-03 creator edits own task (all content fields) and updated_by is the actor",
    !edit1.error &&
      edit1.data?.title === "Edited by creator" &&
      edit1.data?.description === "new desc" &&
      edit1.data?.status === "in_progress" &&
      edit1.data?.priority === "high" &&
      edit1.data?.due_date === "2027-01-15" &&
      edit1.data?.updated_by === creator.userId,
    errText(edit1),
  );
  const edit1Acts = await acts(t1.id);
  const upd = edit1Acts.find((a) => a.action === "task_updated");
  const stCh = edit1Acts.find((a) => a.action === "status_changed");
  check(
    "PERM-03 edit writes task_updated diff + status_changed with actor = creator",
    edit1Acts.length === 3 &&
      upd?.actor_id === creator.userId &&
      upd?.metadata?.changes?.title?.from === "Edit me" &&
      upd?.metadata?.changes?.title?.to === "Edited by creator" &&
      upd?.metadata?.changes?.priority?.from === "low" &&
      upd?.metadata?.changes?.priority?.to === "high" &&
      upd?.metadata?.changes?.due_date?.from === "2026-12-30" &&
      upd?.metadata?.changes?.due_date?.to === "2027-01-15" &&
      upd?.metadata?.description?.changed === true &&
      stCh?.metadata?.from === "todo" &&
      stCh?.metadata?.to === "in_progress",
    JSON.stringify(edit1Acts),
  );

  const noop = await creator.client.rpc("update_task", {
    p_task_id: t1.id,
    p_patch: { title: "Edited by creator", description: "new desc", status: "in_progress", priority: "high", due_date: "2027-01-15" },
  });
  check("no-op update succeeds but writes no activity", !noop.error && (await acts(t1.id)).length === 3, errText(noop));

  const partial = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: { priority: "medium" } });
  const partialActs = await acts(t1.id);
  const partialUpd = partialActs.at(-1);
  check(
    "partial update only logs the changed field",
    !partial.error &&
      partial.data?.priority === "medium" &&
      partialActs.length === 4 &&
      partialUpd.action === "task_updated" &&
      JSON.stringify(Object.keys(partialUpd.metadata.changes)) === JSON.stringify(["priority"]),
    JSON.stringify(partialUpd),
  );

  const cleared = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: { due_date: null } });
  const clearedActs = await acts(t1.id);
  check(
    "due_date: null clears the due date and logs from/to null",
    !cleared.error && cleared.data?.due_date === null && clearedActs.at(-1).metadata?.changes?.due_date?.to === null,
    JSON.stringify(clearedActs.at(-1)),
  );

  for (const [label, patch] of [
    ["created_by", { created_by: outsider.userId }],
    ["workspace_id", { workspace_id: otherWsId }],
    ["deleted_at", { deleted_at: new Date().toISOString() }],
    ["deleted_by", { deleted_by: owner.userId }],
    ["unknown key", { bogus: 1 }],
  ]) {
    const res = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: patch });
    check(`PERM-15 forbidden patch key rejected (${label})`, hasCode(res, "INVALID_INPUT"), errText(res));
  }
  const afterForbidden = await admin.from("tasks").select("title, created_by, workspace_id, deleted_at").eq("id", t1.id).single();
  check(
    "PERM-15 forbidden keys leave created_by/workspace_id/deleted_at untouched",
    afterForbidden.data?.created_by === creator.userId &&
      afterForbidden.data?.workspace_id === wsId &&
      afterForbidden.data?.deleted_at === null &&
      afterForbidden.data?.title === "Edited by creator",
    JSON.stringify(afterForbidden.data),
  );

  for (const [label, patch] of [
    ["non-object patch (array)", ["x"]],
    ["non-object patch (string)", "oops"],
    ["blank title", { title: "   " }],
    ["long title", { title: "x".repeat(121) }],
    ["long description", { description: "x".repeat(5001) }],
    ["invalid status", { status: "blocked" }],
    ["invalid priority", { priority: "urgent" }],
    ["invalid due_date", { due_date: "not-a-date" }],
    ["invalid assignee uuid", { assignee_id: "not-a-uuid" }],
    ["non-string title", { title: 123 }],
  ]) {
    const res = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: patch });
    check(`update_task rejects invalid input (${label})`, hasCode(res, "INVALID_INPUT"), errText(res));
  }

  const missing = await creator.client.rpc("update_task", { p_task_id: "00000000-0000-4000-8000-000000000000", p_patch: { title: "Ghost" } });
  check("update of an unknown task returns NOT_FOUND", hasCode(missing, "NOT_FOUND"), errText(missing));

  // =========================================================================
  // C. Assignment and edit matrix (PERM-05..13)
  // =========================================================================
  const assign1 = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: assignee.userId } });
  const assign1Acts = await acts(t1.id);
  check(
    "PERM-05 creator assigns own task to a member (assignee_changed logged)",
    !assign1.error &&
      assign1.data?.assignee_id === assignee.userId &&
      assign1Acts.at(-1).action === "assignee_changed" &&
      assign1Acts.at(-1).metadata?.from_user_id === null &&
      assign1Acts.at(-1).metadata?.to_user_id === assignee.userId &&
      assign1Acts.at(-1).actor_id === creator.userId,
    JSON.stringify(assign1Acts.at(-1)),
  );

  const assigneeEdit = await assignee.client.rpc("update_task", {
    p_task_id: t1.id,
    p_patch: { title: "Edited by assignee", description: "assignee desc", status: "done", priority: "low", due_date: "2027-02-01" },
  });
  const assigneeActs = await acts(t1.id);
  check(
    "PERM-06 assignee (not creator) edits title/description/status/priority/due_date",
    !assigneeEdit.error &&
      assigneeEdit.data?.title === "Edited by assignee" &&
      assigneeEdit.data?.status === "done" &&
      assigneeEdit.data?.priority === "low" &&
      assigneeEdit.data?.due_date === "2027-02-01" &&
      assigneeEdit.data?.updated_by === assignee.userId,
    errText(assigneeEdit),
  );
  check(
    "PERM-06 activity records the assignee as actor",
    assigneeActs.at(-1).actor_id === assignee.userId && assigneeActs.at(-1).action === "status_changed",
    JSON.stringify(assigneeActs.at(-1)),
  );

  const assigneeReassign = await assignee.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: other.userId } });
  check("PERM-08 assignee cannot change the assignee", hasCode(assigneeReassign, "FORBIDDEN"), errText(assigneeReassign));
  const assigneeClear = await assignee.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: null } });
  check("PERM-08 assignee cannot clear the assignee", hasCode(assigneeClear, "FORBIDDEN"), errText(assigneeClear));
  const assigneeMixed = await assignee.client.rpc("update_task", { p_task_id: t1.id, p_patch: { title: "Sneaky", assignee_id: null } });
  check(
    "PERM-08 patch containing assignee_id is rejected entirely for an assignee (title unchanged)",
    hasCode(assigneeMixed, "FORBIDDEN") && (await admin.from("tasks").select("title").eq("id", t1.id).single()).data?.title === "Edited by assignee",
    errText(assigneeMixed),
  );
  const stillAssigned = await admin.from("tasks").select("assignee_id").eq("id", t1.id).single();
  check("PERM-08 assignee stays unchanged after rejected attempts", stillAssigned.data?.assignee_id === assignee.userId, JSON.stringify(stillAssigned.data));

  const assigneeDelete = await assignee.client.rpc("delete_task", { p_task_id: t1.id });
  check("PERM-07 assignee cannot delete the task (still active)", hasCode(assigneeDelete, "FORBIDDEN") && (await admin.from("tasks").select("deleted_at").eq("id", t1.id).single()).data?.deleted_at === null, errText(assigneeDelete));

  const otherEdit = await other.client.rpc("update_task", { p_task_id: t1.id, p_patch: { title: "Other edit" } });
  check("PERM-09 unrelated member cannot edit", hasCode(otherEdit, "FORBIDDEN"), errText(otherEdit));
  const otherAssign = await other.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: other.userId } });
  check("PERM-09 unrelated member cannot assign", hasCode(otherAssign, "FORBIDDEN"), errText(otherAssign));
  const otherDelete = await other.client.rpc("delete_task", { p_task_id: t1.id });
  check("PERM-09 unrelated member cannot delete", hasCode(otherDelete, "FORBIDDEN"), errText(otherDelete));

  const otherRead = await other.client.from("tasks").select("id, title").eq("id", t1.id);
  const otherActs = await other.client.rpc("list_task_activities", { p_task_id: t1.id, p_limit: 30 });
  check("other member can read active task + its activity log", otherRead.data?.length === 1 && (otherActs.data ?? []).length >= 5, `${otherRead.data?.length} row / ${(otherActs.data ?? []).length} acts`);

  const unassign1 = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: null } });
  const unassignActs = await acts(t1.id);
  check(
    "creator can clear the assignee (activity from -> null)",
    !unassign1.error && unassign1.data?.assignee_id === null && unassignActs.at(-1).action === "assignee_changed" && unassignActs.at(-1).metadata?.from_user_id === assignee.userId && unassignActs.at(-1).metadata?.to_user_id === null,
    JSON.stringify(unassignActs.at(-1)),
  );
  const oldAssigneeEdit = await assignee.client.rpc("update_task", { p_task_id: t1.id, p_patch: { title: "Too late" } });
  check("PERM-10 unassigned member can no longer edit", hasCode(oldAssigneeEdit, "FORBIDDEN"), errText(oldAssigneeEdit));

  const assign2 = await creator.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: other.userId } });
  const oldAssigneeEdit2 = await assignee.client.rpc("update_task", { p_task_id: t1.id, p_patch: { title: "Still too late" } });
  const newAssigneeEdit = await other.client.rpc("update_task", { p_task_id: t1.id, p_patch: { priority: "high" } });
  check(
    "PERM-11 reassigned task: previous assignee rejected, new assignee can edit",
    !assign2.error && hasCode(oldAssigneeEdit2, "FORBIDDEN") && !newAssigneeEdit.error && newAssigneeEdit.data?.priority === "high",
    `${errText(oldAssigneeEdit2)} / ${errText(newAssigneeEdit)}`,
  );

  // PERM-12: creator assigns self, clears self, still keeps creator rights.
  const t12Res = await creator.client.rpc("create_task", { p_title: "Creator stays", p_assignee_id: creator.userId });
  if (t12Res.error) throw t12Res.error;
  const t12 = t12Res.data;
  const selfClear = await creator.client.rpc("update_task", { p_task_id: t12.id, p_patch: { assignee_id: null } });
  const creatorStillEdits = await creator.client.rpc("update_task", { p_task_id: t12.id, p_patch: { title: "Creator still edits" } });
  const creatorStillAssigns = await creator.client.rpc("update_task", { p_task_id: t12.id, p_patch: { assignee_id: other.userId } });
  const creatorStillDeletes = await creator.client.rpc("delete_task", { p_task_id: t12.id });
  check(
    "PERM-12 creator who clears themselves stays creator (edit, assign, delete)",
    !selfClear.error && selfClear.data?.assignee_id === null && !creatorStillEdits.error && !creatorStillAssigns.error && !creatorStillDeletes.error && creatorStillDeletes.data?.deleted_at !== null,
    [errText(selfClear), errText(creatorStillEdits), errText(creatorStillAssigns), errText(creatorStillDeletes)].join(" / "),
  );

  // PERM-13: owner can edit, assign, delete anyone's task; owner can be assignee.
  const ownerEdit = await owner.client.rpc("update_task", { p_task_id: t1.id, p_patch: { title: "Owner touch" } });
  const ownerAssign = await owner.client.rpc("update_task", { p_task_id: t1.id, p_patch: { assignee_id: owner.userId } });
  const ownerDelete = await owner.client.rpc("delete_task", { p_task_id: t1.id });
  check(
    "PERM-13 owner edits, assigns (to self) and deletes another member's task",
    !ownerEdit.error && ownerEdit.data?.updated_by === owner.userId && !ownerAssign.error && ownerAssign.data?.assignee_id === owner.userId && !ownerDelete.error && ownerDelete.data?.deleted_at !== null && ownerDelete.data?.deleted_by === owner.userId,
    [errText(ownerEdit), errText(ownerAssign), errText(ownerDelete)].join(" / "),
  );
  const ownerDelActs = await acts(t1.id);
  check(
    "PERM-13 task_deleted activity written with actor = owner",
    ownerDelActs.at(-1).action === "task_deleted" && ownerDelActs.at(-1).actor_id === owner.userId,
    JSON.stringify(ownerDelActs.at(-1)),
  );

  // =========================================================================
  // D. Cross-workspace isolation (PERM-16)
  // =========================================================================
  const isoRes = await creator.client.rpc("create_task", { p_title: "Isolated task" });
  if (isoRes.error) throw isoRes.error;
  const iso = isoRes.data;
  const isoRead = await outsider.client.from("tasks").select("id").eq("id", iso.id);
  const isoActsRead = await outsider.client.from("task_activities").select("id").eq("task_id", iso.id);
  check("PERM-16 outsider cannot read another workspace's task (RLS)", (isoRead.data ?? []).length === 0, JSON.stringify(isoRead));
  check("PERM-16 outsider cannot read another workspace's activity (RLS)", (isoActsRead.data ?? []).length === 0, JSON.stringify(isoActsRead));
  for (const [label, name, args] of [
    ["update", "update_task", { p_task_id: iso.id, p_patch: { title: "Cross" } }],
    ["delete", "delete_task", { p_task_id: iso.id }],
    ["restore", "restore_task", { p_task_id: iso.id }],
    ["permanent delete", "permanently_delete_task", { p_task_id: iso.id }],
    ["list activities", "list_task_activities", { p_task_id: iso.id }],
  ]) {
    const res = await outsider.client.rpc(name, args);
    check(`PERM-16 outsider ${label} via RPC returns NOT_FOUND`, hasCode(res, "NOT_FOUND"), errText(res));
  }
  const creatorOtherWs = await creator.client.from("tasks").select("id").eq("workspace_id", otherWsId);
  check("PERM-16 member cannot list tasks of another workspace", (creatorOtherWs.data ?? []).length === 0, JSON.stringify(creatorOtherWs));

  // =========================================================================
  // E. Trash (PERM-17..22, PERM-04)
  // =========================================================================
  const t17Res = await owner.client.rpc("create_task", { p_title: "Owner trash", p_assignee_id: assignee.userId });
  if (t17Res.error) throw t17Res.error;
  const t17 = t17Res.data;
  const t17Delete = await owner.client.rpc("delete_task", { p_task_id: t17.id });
  check(
    "PERM-17 owner deletes a task assigned to a member -> soft deleted, owner sees it in Trash",
    !t17Delete.error && t17Delete.data?.deleted_at !== null && t17Delete.data?.deleted_by === owner.userId,
    errText(t17Delete),
  );
  const assigneeTrashRead = await assignee.client.from("tasks").select("id").eq("id", t17.id);
  const assigneeTrashEdit = await assignee.client.rpc("update_task", { p_task_id: t17.id, p_patch: { title: "Trash edit" } });
  const assigneeTrashActs = await assignee.client.rpc("list_task_activities", { p_task_id: t17.id });
  const ownerTrashRead = await owner.client.from("tasks").select("id, deleted_at").eq("id", t17.id);
  check("PERM-17/18 assignee cannot see, edit or read activity of a trashed task", (assigneeTrashRead.data ?? []).length === 0 && hasCode(assigneeTrashEdit, "NOT_FOUND") && hasCode(assigneeTrashActs, "NOT_FOUND"), `${errText(assigneeTrashEdit)} / ${errText(assigneeTrashActs)}`);
  check("PERM-17 owner still sees the trashed task via RLS", ownerTrashRead.data?.length === 1 && ownerTrashRead.data[0].deleted_at !== null, JSON.stringify(ownerTrashRead));

  const t17bRes = await creator.client.rpc("create_task", { p_title: "Creator trash", p_assignee_id: assignee.userId });
  if (t17bRes.error) throw t17bRes.error;
  const t17b = t17bRes.data;
  const t17bDelete = await creator.client.rpc("delete_task", { p_task_id: t17b.id });
  check("PERM-04 member creator can delete own task (soft delete -> Trash)", !t17bDelete.error && t17bDelete.data?.deleted_at !== null && t17bDelete.data?.deleted_by === creator.userId, errText(t17bDelete));

  const creatorTrashEdit = await creator.client.rpc("update_task", { p_task_id: t17b.id, p_patch: { title: "Own trash edit" } });
  check("PERM-17/22 member creator cannot edit their own trashed task", hasCode(creatorTrashEdit, "NOT_FOUND"), errText(creatorTrashEdit));
  const creatorRestore = await creator.client.rpc("restore_task", { p_task_id: t17b.id });
  const creatorPermanent = await creator.client.rpc("permanently_delete_task", { p_task_id: t17b.id });
  const assigneeRestore = await assignee.client.rpc("restore_task", { p_task_id: t17b.id });
  const assigneePermanent = await assignee.client.rpc("permanently_delete_task", { p_task_id: t17b.id });
  check(
    "PERM-18 member (creator or assignee) cannot restore or permanently delete a trashed task",
    hasCode(creatorRestore, "NOT_FOUND") && hasCode(creatorPermanent, "NOT_FOUND") && hasCode(assigneeRestore, "NOT_FOUND") && hasCode(assigneePermanent, "NOT_FOUND"),
    [errText(creatorRestore), errText(creatorPermanent), errText(assigneeRestore), errText(assigneePermanent)].join(" / "),
  );

  const ownerTrashEdit = await owner.client.rpc("update_task", { p_task_id: t17b.id, p_patch: { title: "Owner trash edit" } });
  check("PERM-22 owner cannot edit a trashed task until restored", hasCode(ownerTrashEdit, "TASK_NOT_ACTIVE"), errText(ownerTrashEdit));
  const ownerTrashDelete = await owner.client.rpc("delete_task", { p_task_id: t17b.id });
  check("deleting an already trashed task returns TASK_NOT_ACTIVE", hasCode(ownerTrashDelete, "TASK_NOT_ACTIVE"), errText(ownerTrashDelete));

  const permActive = await owner.client.rpc("permanently_delete_task", { p_task_id: iso.id });
  check("PERM-20 owner cannot permanently delete an active task", hasCode(permActive, "TASK_NOT_DELETED"), errText(permActive));

  const ownerActsTrash = await owner.client.rpc("list_task_activities", { p_task_id: t17b.id, p_limit: 30 });
  check("owner can read activity of a trashed task (includes task_deleted)", !ownerActsTrash.error && (ownerActsTrash.data ?? [])[0]?.action === "task_deleted", errText(ownerActsTrash));

  const restore1 = await owner.client.rpc("restore_task", { p_task_id: t17b.id });
  const restoreActs = await acts(t17b.id);
  const assigneeSeesRestored = await assignee.client.from("tasks").select("id").eq("id", t17b.id);
  const assigneeEditsRestored = await assignee.client.rpc("update_task", { p_task_id: t17b.id, p_patch: { title: "Restored assignment" } });
  check(
    "PERM-19 owner restores a task: active again, visible + editable by assignee, task_restored logged",
    !restore1.error &&
      restore1.data?.deleted_at === null &&
      restore1.data?.deleted_by === null &&
      restoreActs.at(-1).action === "task_restored" &&
      restoreActs.at(-1).actor_id === owner.userId &&
      assigneeSeesRestored.data?.length === 1 &&
      !assigneeEditsRestored.error,
    `${errText(restore1)} / ${errText(assigneeEditsRestored)}`,
  );
  const restoreActive = await owner.client.rpc("restore_task", { p_task_id: t17b.id });
  check("restoring an active task returns TASK_NOT_DELETED", hasCode(restoreActive, "TASK_NOT_DELETED"), errText(restoreActive));

  const delAgain = await owner.client.rpc("delete_task", { p_task_id: t17b.id });
  if (delAgain.error) throw delAgain.error;
  const permDelete = await owner.client.rpc("permanently_delete_task", { p_task_id: t17b.id });
  const goneTask = await admin.from("tasks").select("id").eq("id", t17b.id);
  const goneActs = await admin.from("task_activities").select("id").eq("task_id", t17b.id);
  const goneRpc = await owner.client.rpc("list_task_activities", { p_task_id: t17b.id });
  check(
    "PERM-21 owner permanently deletes a trashed task: task and its activity log are gone",
    !permDelete.error && (goneTask.data ?? []).length === 0 && (goneActs.data ?? []).length === 0 && hasCode(goneRpc, "NOT_FOUND"),
    `${errText(permDelete)} / ${goneTask.data?.length} task / ${goneActs.data?.length} acts`,
  );

  // =========================================================================
  // F. Direct table access (PERM-36, PERM-37)
  // =========================================================================
  const directInsertTask = await owner.client.from("tasks").insert({ workspace_id: wsId, title: "Direct", created_by: owner.userId });
  check("PERM-36 authenticated cannot INSERT tasks directly", !!directInsertTask.error, errText(directInsertTask));
  const directUpdateTask = await owner.client.from("tasks").update({ title: "Hacked" }).eq("id", iso.id);
  check("PERM-36 authenticated cannot UPDATE tasks directly", !!directUpdateTask.error, errText(directUpdateTask));
  const directDeleteTask = await owner.client.from("tasks").delete().eq("id", iso.id);
  check("PERM-36 authenticated cannot DELETE tasks directly", !!directDeleteTask.error, errText(directDeleteTask));
  const directInsertAct = await owner.client.from("task_activities").insert({ workspace_id: wsId, task_id: iso.id, actor_id: owner.userId, action: "task_created" });
  check("PERM-36 authenticated cannot INSERT task_activities directly", !!directInsertAct.error, errText(directInsertAct));
  const directUpdateAct = await owner.client.from("task_activities").update({ action: "task_deleted" }).eq("task_id", iso.id);
  check("PERM-37 authenticated cannot UPDATE task_activities (even owner)", !!directUpdateAct.error, errText(directUpdateAct));
  const directDeleteAct = await owner.client.from("task_activities").delete().eq("task_id", iso.id);
  check("PERM-37 authenticated cannot DELETE task_activities (even owner)", !!directDeleteAct.error, errText(directDeleteAct));
  const isoCheck = await admin.from("tasks").select("title").eq("id", iso.id).single();
  check("PERM-36 task remains unchanged after direct DML attempts", isoCheck.data?.title === "Isolated task", JSON.stringify(isoCheck.data));
  const anonReadTasks = await anon.from("tasks").select("id");
  const anonReadActs = await anon.from("task_activities").select("id");
  check("anon cannot read tasks or task_activities", !!anonReadTasks.error && !!anonReadActs.error, `${errText(anonReadTasks)} / ${errText(anonReadActs)}`);

  // =========================================================================
  // G. Activity RPC: visibility, ordering, pagination, limits
  // =========================================================================
  const tActRes = await creator.client.rpc("create_task", { p_title: "Activity probe", p_description: "first" });
  if (tActRes.error) throw tActRes.error;
  const tAct = tActRes.data;
  await creator.client.rpc("update_task", { p_task_id: tAct.id, p_patch: { priority: "high" } });
  await creator.client.rpc("update_task", { p_task_id: tAct.id, p_patch: { status: "in_progress" } });
  await creator.client.rpc("update_task", { p_task_id: tAct.id, p_patch: { assignee_id: other.userId } });

  const listAll = await other.client.rpc("list_task_activities", { p_task_id: tAct.id, p_limit: 30 });
  const rows = listAll.data ?? [];
  check(
    "list_task_activities returns newest first with actor names and metadata",
    !listAll.error &&
      rows.length === 4 &&
      rows[0].action === "assignee_changed" &&
      rows[1].action === "status_changed" &&
      rows[2].action === "task_updated" &&
      rows[3].action === "task_created" &&
      rows.every((r) => r.actor_id === creator.userId && r.actor_name === "Probe creator") &&
      rows[0].id > rows[1].id &&
      rows[1].id > rows[2].id &&
      rows[2].id > rows[3].id,
    JSON.stringify(rows.map((r) => [r.id, r.action])),
  );
  const page1 = await other.client.rpc("list_task_activities", { p_task_id: tAct.id, p_limit: 2 });
  const page2 = await other.client.rpc("list_task_activities", { p_task_id: tAct.id, p_limit: 2, p_before_id: page1.data?.[1]?.id });
  check(
    "list_task_activities paginates with before_id without overlap or gaps",
    (page1.data ?? []).length === 2 &&
      (page2.data ?? []).length === 2 &&
      page1.data[1].id === page2.data[0].id + 1 &&
      page2.data.at(-1).action === "task_created",
    JSON.stringify([(page1.data ?? []).map((r) => r.id), (page2.data ?? []).map((r) => r.id)]),
  );
  const limit0 = await other.client.rpc("list_task_activities", { p_task_id: tAct.id, p_limit: 0 });
  const limit31 = await other.client.rpc("list_task_activities", { p_task_id: tAct.id, p_limit: 31 });
  check("list_task_activities rejects limit outside 1..30", hasCode(limit0, "INVALID_INPUT") && hasCode(limit31, "INVALID_INPUT"), `${errText(limit0)} / ${errText(limit31)}`);
  const actUnknown = await other.client.rpc("list_task_activities", { p_task_id: "00000000-0000-4000-8000-000000000000" });
  check("list_task_activities on unknown task returns NOT_FOUND", hasCode(actUnknown, "NOT_FOUND"), errText(actUnknown));

  const tActDelete = await owner.client.rpc("delete_task", { p_task_id: tAct.id });
  if (tActDelete.error) throw tActDelete.error;
  const memberTrashActs = await other.client.rpc("list_task_activities", { p_task_id: tAct.id });
  const ownerTrashActs = await owner.client.rpc("list_task_activities", { p_task_id: tAct.id });
  check(
    "trash activity is owner-only (member NOT_FOUND, owner sees task_deleted)",
    hasCode(memberTrashActs, "NOT_FOUND") && !ownerTrashActs.error && ownerTrashActs.data?.[0]?.action === "task_deleted",
    `${errText(memberTrashActs)} / owner rows ${ownerTrashActs.data?.length}`,
  );
  const tActRestore = await owner.client.rpc("restore_task", { p_task_id: tAct.id });
  if (tActRestore.error) throw tActRestore.error;

  // =========================================================================
  // H. Membership removal: unassign active + trashed tasks (PERM-23..27)
  // =========================================================================
  const remActiveRes = await creator.client.rpc("create_task", { p_title: "Remove active", p_assignee_id: assignee.userId });
  const remTrashRes = await creator.client.rpc("create_task", { p_title: "Remove trashed", p_assignee_id: assignee.userId });
  if (remActiveRes.error || remTrashRes.error) throw remActiveRes.error ?? remTrashRes.error;
  const remActive = remActiveRes.data;
  const remTrash = remTrashRes.data;
  const remTrashDelete = await creator.client.rpc("delete_task", { p_task_id: remTrash.id });
  if (remTrashDelete.error) throw remTrashDelete.error;
  const remOwnRes = await assignee.client.rpc("create_task", { p_title: "Assignee own", p_assignee_id: owner.userId });
  if (remOwnRes.error) throw remOwnRes.error;
  const remOwn = remOwnRes.data;

  const memberRemove = await other.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: assignee.userId });
  check("PERM-27 non-owner cannot remove a member", hasCode(memberRemove, "FORBIDDEN"), errText(memberRemove));
  const ownerRemoveSelf = await owner.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: owner.userId });
  check("PERM-26 owner cannot remove themselves", hasCode(ownerRemoveSelf, "INVALID_INPUT"), errText(ownerRemoveSelf));
  const memberRemoveOwner = await other.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: owner.userId });
  check("PERM-27 non-owner cannot remove the owner", hasCode(memberRemoveOwner, "FORBIDDEN"), errText(memberRemoveOwner));

  const removeOk = await owner.client.rpc("remove_workspace_member", { p_workspace_id: wsId, p_user_id: assignee.userId });
  check("PERM-23 owner removes a member", !removeOk.error, errText(removeOk));

  const remActiveRow = await admin.from("tasks").select("assignee_id, updated_by, deleted_at").eq("id", remActive.id).single();
  const remActiveActs = await acts(remActive.id);
  const remActiveUnassign = remActiveActs.at(-1);
  check(
    "PERM-23 active task assigned to removed member becomes unassigned + activity logged",
    remActiveRow.data?.assignee_id === null &&
      remActiveRow.data?.updated_by === owner.userId &&
      remActiveRow.data?.deleted_at === null &&
      remActiveUnassign?.action === "assignee_changed" &&
      remActiveUnassign?.actor_id === owner.userId &&
      remActiveUnassign?.metadata?.from_user_id === assignee.userId &&
      remActiveUnassign?.metadata?.to_user_id === null,
    JSON.stringify(remActiveRow.data) + " " + JSON.stringify(remActiveUnassign),
  );

  const remTrashRow = await admin.from("tasks").select("assignee_id, deleted_at").eq("id", remTrash.id).single();
  const remTrashActs = await acts(remTrash.id);
  const remTrashUnassign = remTrashActs.at(-1);
  check(
    "PERM-23 trashed task assigned to removed member is unassigned + activity logged",
    remTrashRow.data?.assignee_id === null &&
      remTrashRow.data?.deleted_at !== null &&
      remTrashUnassign?.action === "assignee_changed" &&
      remTrashUnassign?.metadata?.from_user_id === assignee.userId &&
      remTrashUnassign?.metadata?.to_user_id === null,
    JSON.stringify(remTrashRow.data) + " " + JSON.stringify(remTrashUnassign),
  );

  const remOwnRow = await admin.from("tasks").select("created_by, assignee_id").eq("id", remOwn.id).single();
  check("PERM-23 tasks created by the removed member stay untouched", remOwnRow.data?.created_by === assignee.userId && remOwnRow.data?.assignee_id === owner.userId, JSON.stringify(remOwnRow.data));

  const removedTasksRead = await assignee.client.from("tasks").select("id");
  const removedActsRead = await assignee.client.from("task_activities").select("id");
  const removedUpdate = await assignee.client.rpc("update_task", { p_task_id: remOwn.id, p_patch: { title: "Ghost edit" } });
  const removedCreate = await assignee.client.rpc("create_task", { p_title: "Ghost task" });
  const removedListActs = await assignee.client.rpc("list_task_activities", { p_task_id: remActive.id });
  check(
    "PERM-24 removed member loses all task read/mutate access immediately",
    (removedTasksRead.data ?? []).length === 0 &&
      (removedActsRead.data ?? []).length === 0 &&
      hasCode(removedUpdate, "NOT_FOUND") &&
      hasCode(removedCreate, "NOT_IN_WORKSPACE") &&
      hasCode(removedListActs, "NOT_FOUND"),
    `${removedTasksRead.data?.length}/${removedActsRead.data?.length} rows; ${errText(removedUpdate)}; ${errText(removedCreate)}`,
  );

  // PERM-25: invite the removed member back and let them accept.
  const reToken = newToken();
  const reInvite = await owner.client.rpc("create_invitation", {
    p_workspace_id: wsId,
    p_email: emails.assignee,
    p_token_hash: hash(reToken),
    p_expires_at: inDays(7),
  });
  if (reInvite.error) throw reInvite.error;
  const reAccept = await assignee.client.rpc("accept_invitation", { p_token: reToken });
  check("PERM-25 removed member can be invited back and accept", !reAccept.error && reAccept.data === wsId, errText(reAccept));
  const backRead = await assignee.client.from("tasks").select("id").eq("id", remActive.id);
  const backCreatorEdit = await assignee.client.rpc("update_task", { p_task_id: remOwn.id, p_patch: { title: "Back again" } });
  const backCreatorAssign = await assignee.client.rpc("update_task", { p_task_id: remOwn.id, p_patch: { assignee_id: creator.userId } });
  const backNotAssigneeEdit = await assignee.client.rpc("update_task", { p_task_id: remActive.id, p_patch: { title: "Not mine" } });
  const backNotAssigneeDelete = await assignee.client.rpc("delete_task", { p_task_id: remActive.id });
  check(
    "PERM-25 returning member regains creator rights on old tasks but not assignee rights that were removed",
    (backRead.data ?? []).length === 1 &&
      !backCreatorEdit.error &&
      backCreatorEdit.data?.title === "Back again" &&
      !backCreatorAssign.error &&
      backCreatorAssign.data?.assignee_id === creator.userId &&
      hasCode(backNotAssigneeEdit, "FORBIDDEN") &&
      hasCode(backNotAssigneeDelete, "FORBIDDEN"),
    [errText(backCreatorEdit), errText(backCreatorAssign), errText(backNotAssigneeEdit), errText(backNotAssigneeDelete)].join(" / "),
  );

  // =========================================================================
  // I. Concurrency (PERM-40): row lock serializes assignee edit vs unassign
  // =========================================================================
  const concRes = await creator.client.rpc("create_task", { p_title: "Concurrent", p_assignee_id: assignee.userId });
  if (concRes.error) throw concRes.error;
  const conc = concRes.data;
  const [assigneeRace, unassignRace] = await Promise.all([
    assignee.client.rpc("update_task", { p_task_id: conc.id, p_patch: { title: "Race edit" } }),
    creator.client.rpc("update_task", { p_task_id: conc.id, p_patch: { assignee_id: null } }),
  ]);
  const concFinal = await admin.from("tasks").select("title, assignee_id").eq("id", conc.id).single();
  const raceConsistent =
    !unassignRace.error &&
    concFinal.data?.assignee_id === null &&
    (assigneeRace.error ? hasCode(assigneeRace, "FORBIDDEN") : concFinal.data?.title === "Race edit");
  check(
    "PERM-40 concurrent assignee edit + unassign serialize cleanly (stale permission rejected)",
    raceConsistent,
    `edit=${assigneeRace.error ? errText(assigneeRace) : "ok"} / unassign=${errText(unassignRace)} / final=${JSON.stringify(concFinal.data)}`,
  );
  const afterRaceEdit = await assignee.client.rpc("update_task", { p_task_id: conc.id, p_patch: { title: "After race" } });
  check("PERM-40 after the race the unassigned member is rejected", hasCode(afterRaceEdit, "FORBIDDEN"), errText(afterRaceEdit));
} catch (err) {
  check("unexpected error", false, err?.message ?? String(err));
} finally {
  for (const wsId of createdWorkspaceIds) await admin.from("workspaces").delete().eq("id", wsId);
  for (const userId of createdUserIds) await admin.auth.admin.deleteUser(userId);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
