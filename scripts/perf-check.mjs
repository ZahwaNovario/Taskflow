// Performance & pagination check on 2,000 active tasks in a temporary workspace.
// Measures real query round-trips (incl. network) for the board/list/filter/search/quick-count paths.
// Usage: node scripts/perf-check.mjs
import { createClient } from "@supabase/supabase-js";

import { loadEnv } from "./lib/env.mjs";

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = "taskflow-dev-123";
const TASK_COUNT = 2000;
const BUDGET_MS = 500;

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const suffix = Date.now().toString(36);
const email = `perf-${suffix}@taskflow.dev`;

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    min: Math.round(sorted[0]),
    median: Math.round(sorted[Math.floor(sorted.length / 2)]),
    max: Math.round(sorted[sorted.length - 1]),
  };
}

async function measure(label, fn, runs = 5) {
  const samples = [];
  let last;
  for (let i = 0; i < runs; i++) {
    const started = performance.now();
    last = await fn();
    samples.push(performance.now() - started);
    if (last?.error) throw new Error(`${label}: ${last.error.message}`);
  }
  const s = stats(samples);
  const pass = s.median <= BUDGET_MS;
  console.log(`${pass ? "PASS" : "SLOW"}  ${label.padEnd(42)} min ${s.min}ms · median ${s.median}ms · max ${s.max}ms (budget ${BUDGET_MS}ms)`);
  return { pass, last, ...s };
}

let userId;
let wsId;
try {
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: "Perf Probe" },
  });
  if (createError) throw createError;
  userId = created.user.id;

  const client = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInError) throw signInError;
  const ws = await client.rpc("create_workspace", { p_name: `Perf Lab ${suffix}` });
  if (ws.error) throw ws.error;
  wsId = ws.data;

  const statuses = ["todo", "in_progress", "done"];
  const priorities = ["low", "medium", "high"];
  const base = Date.parse("2026-01-01T00:00:00Z");
  const dueBase = Date.parse("2026-12-01T00:00:00Z");
  const rows = Array.from({ length: TASK_COUNT }, (_, i) => ({
    workspace_id: wsId,
    title: i === 1999 ? "Perf needle target" : `Perf task ${String(i + 1).padStart(4, "0")}`,
    description: i % 10 === 0 ? `Quarterly review notes batch ${i}` : "",
    status: statuses[i % 3],
    priority: priorities[i % 3],
    assignee_id: i % 4 === 0 ? null : userId,
    due_date: i % 5 === 0 ? null : new Date(dueBase + (i % 40) * 86_400_000).toISOString().slice(0, 10),
    created_by: userId,
    updated_by: userId,
    created_at: new Date(base + i * 60_000).toISOString(),
    updated_at: new Date(base + i * 60_000).toISOString(),
  }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await admin.from("tasks").insert(rows.slice(i, i + 500));
    if (error) throw error;
  }

  const activeBase = () =>
    client.from("tasks").select("id, title, status, priority, assignee_id, due_date, created_by, created_at, updated_at", { count: "exact" })
      .eq("workspace_id", wsId).is("deleted_at", null);

  const results = [];
  results.push(
    await measure("board column (todo, limit 50 + count)", () =>
      activeBase().eq("status", "todo")
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("priority", { ascending: false }).order("created_at", { ascending: false }).order("id", { ascending: true }).limit(50),
    ),
  );
  if (results[0].last.count !== Math.ceil(TASK_COUNT / 3) || results[0].last.data.length !== 50) {
    throw new Error(`board column unexpected: count=${results[0].last.count} rows=${results[0].last.data?.length}`);
  }

  results.push(
    await measure("list default (limit 50 + count)", () =>
      activeBase().order("due_date", { ascending: true, nullsFirst: false }).order("priority", { ascending: false })
        .order("created_at", { ascending: false }).order("id", { ascending: true }).limit(50),
    ),
  );
  results.push(
    await measure("list filter (priority + assignee + search)", () =>
      activeBase().in("priority", ["high"]).eq("assignee_id", userId)
        .or('title.ilike."*perf*",description.ilike."*perf*"')
        .order("due_date", { ascending: true, nullsFirst: false }).limit(50),
    ),
  );
  const search = await measure("search needle across 2000 tasks", () =>
    activeBase().or('title.ilike."*needle*",description.ilike."*needle*"').limit(50),
  );
  if (search.last.data.length !== 1 || search.last.data[0].title !== "Perf needle target") {
    throw new Error(`search unexpected: ${JSON.stringify(search.last.data?.map((r) => r.title))}`);
  }
  results.push(search);

  results.push(
    await measure("quick chip counts (5 head queries)", async () => {
      const head = () => client.from("tasks").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).is("deleted_at", null);
      const [assigned, created, overdue, today, total] = await Promise.all([
        head().eq("assignee_id", userId),
        head().eq("created_by", userId),
        head().lt("due_date", "2026-12-23").neq("status", "done"),
        head().eq("due_date", "2026-12-23").neq("status", "done"),
        head(),
      ]);
      return { data: [assigned, created, overdue, today, total], error: assigned.error ?? created.error ?? overdue.error ?? today.error ?? total.error, count: total.count };
    }),
  );
  if (results.at(-1).last.count !== TASK_COUNT) throw new Error(`total active expected ${TASK_COUNT}, got ${results.at(-1).last.count}`);

  // Pagination: page 2 (rows 50..99) has no overlap with page 1.
  const page1 = await activeBase().order("id", { ascending: true }).range(0, 49);
  const page2 = await activeBase().order("id", { ascending: true }).range(50, 99);
  const overlap = page1.data.filter((row) => page2.data.some((other) => other.id === row.id));
  const paginationOk = page1.data.length === 50 && page2.data.length === 50 && overlap.length === 0;
  console.log(`${paginationOk ? "PASS" : "FAIL"}  pagination page 1 + page 2              50 + 50 rows, no overlap (${overlap.length})`);

  const slow = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - slow}/${results.length} query paths within ${BUDGET_MS}ms (median), pagination ${paginationOk ? "ok" : "FAILED"}.`);
  if (slow || !paginationOk) process.exitCode = 1;
} catch (err) {
  console.error("perf check failed:", err.message ?? err);
  process.exitCode = 1;
} finally {
  if (wsId) await admin.from("workspaces").delete().eq("id", wsId);
  if (userId) await admin.auth.admin.deleteUser(userId);
}
