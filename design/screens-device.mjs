// Taskflow design kit — Tablet (T01–T04) and Mobile (M01–M09) frames.
import {
  t, members, memberList, tasks, taskById, pendingInvite, trashItems, tasksFor, overdueCount, dueTodayCount, fmtDate, TODAY, daysDiff
} from "./data.mjs";
import { esc, icon, logo, avatar, badgeStatus, badgePriority, dueChip, btn, ibtn, seg, langSwitch, chip, pill, dotSep, taskCard } from "./ui.mjs";
import {
  desktopFrame, sidebar, pageHead, viewToolbar, boardColumns, taskDrawer, headActions, activityLog, bottomNav, mTop, mDetailTop
} from "./shell.mjs";

/* ==========================================================================
   Tablet — icon rail (72px), 768×1024 portrait and 1024×768 landscape
   ========================================================================== */
function tbBoard({ id, title, w, h, user = "raka", lang = "en", portrait = false, land = false, overlay = "", headExtra = "", sub = "" }) {
  const actions = headActions(lang);
  const head = pageHead({
    kicker: `<span class="live-dot"></span>${esc(t(lang, "board.kicker"))}`,
    title: t(lang, "board.title"),
    actions
  });
  const toolbar = viewToolbar({ user, lang, scope: "all", quick: null, filterCount: 0 });
  const hint = portrait
    ? `<div style="display:flex;align-items:center;gap:6px;padding:0 24px 10px;font-family:var(--font-mono);font-size:10.5px;line-height:15px;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-500)">Swipe sideways to see Done ${icon("arrow-right", 13, 2)}</div>`
    : "";
  const content = `${hint}${boardColumns({ user, lang, list: tasks, emptyText: "Nothing here with these filters.", addLabels: { todo: "Add task to To do", in_progress: "Add task to In progress", done: "Add task to Done" } })}`;
  return desktopFrame({
    id, title, w, h, user, lang, active: "board", rail: true, frameCls: `tb${portrait ? " tb-portrait" : ""}${land ? " tb-land" : ""}`, head, toolbar, content, overlay
  });
}

function t01() {
  return {
    id: "T01", slug: "t01-board-portrait", title: "T01 · Board — Tablet portrait (768×1024)", group: "tablet", w: 768, h: 1024,
    html: tbBoard({ id: "T01", title: "T01 · Board — Tablet portrait (768×1024)", w: 768, h: 1024, portrait: true })
  };
}
function t02() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.46)"></div>${taskDrawer({ task: taskById("T-014"), viewer: "raka", lang: "en", logLimit: 5 })}`;
  return {
    id: "T02", slug: "t02-task-portrait", title: "T02 · Task drawer — Tablet portrait (768×1024)", group: "tablet", w: 768, h: 1024,
    html: tbBoard({ id: "T02", title: "T02 · Task drawer — Tablet portrait (768×1024)", w: 768, h: 1024, portrait: true, overlay })
  };
}
function t03() {
  return {
    id: "T03", slug: "t03-board-landscape", title: "T03 · Board — Tablet landscape (1024×768)", group: "tablet", w: 1024, h: 768,
    html: tbBoard({ id: "T03", title: "T03 · Board — Tablet landscape (1024×768)", w: 1024, h: 768, land: true })
  };
}
function t04() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.46)"></div>${taskDrawer({ task: taskById("T-014"), viewer: "dimas", lang: "en", logLimit: 3 })}`;
  return {
    id: "T04", slug: "t04-task-landscape", title: "T04 · Task drawer (assignee) — Tablet landscape (1024×768)", group: "tablet", w: 1024, h: 768,
    html: tbBoard({ id: "T04", title: "T04 · Task drawer (assignee) — Tablet landscape (1024×768)", w: 1024, h: 768, land: true, user: "dimas", overlay: `<div class="scrim" style="background:rgba(21,19,16,.46)"></div>${taskDrawer({ task: taskById("T-014"), viewer: "dimas", lang: "en", logLimit: 2 })}` })
  };
}

/* ==========================================================================
   Mobile — 390×844
   ========================================================================== */
const mob = (id, title, slug, inner) => ({
  id, slug, title: `${id} · ${title}`, group: "mobile", w: 390, h: 844,
  html: `<div class="frame mob" data-screen="${id}" data-title="${esc(`${id} · ${title}`)}">${inner}</div>`
});

function mField({ label, inner, helper = "", cls = "" }) {
  return `<div class="field ${cls}"><div class="label" style="font-size:12.5px">${label}</div>${inner}${helper ? `<div class="helper">${helper}</div>` : ""}</div>`;
}
function mSelect(inner) {
  return `<div class="select" style="height:46px;border-radius:12px;padding:0 9px 0 11px"><span class="val">${inner}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div>`;
}

/* ---------- M01 · Sign in ---------- */
function m01() {
  const inner = `<div class="m-auth">
    <div class="m-auth-stamp"><div class="in"></div></div>
    <div class="m-auth-top">
      ${logo("sm", { href: "index.html" })}
      ${langSwitch("en")}
    </div>
    <div class="m-auth-head">
      <div class="kicker" style="color:var(--persimmon-700)">Welcome back</div>
      <h1 class="display t-d3" style="margin-top:10px">Sign in to your desk.</h1>
      <p class="body" style="margin-top:8px;font-size:14px;line-height:22px">Pick up where Studio North left off. Use the email you signed up with.</p>
    </div>
    <div class="m-auth-form">
      ${mField({ label: "Email address", inner: `<div class="input m-input-48"><span class="lead">${icon("mail", 17, 1.9)}</span><span class="ph">you@studio.co</span></div>` })}
      ${mField({ label: "Password", inner: `<div class="input m-input-48"><span class="lead">${icon("lock", 17, 1.9)}</span><span class="ph">Enter your password</span><span class="trail">${icon("eye", 17, 1.9)}</span></div>` })}
      <div class="row-between" style="margin-top:-2px">
        <span class="check on" style="font-size:12.5px"><span class="box">${icon("check", 12, 2.8)}</span>Remember me</span>
        <a class="sm-m link" href="#forgot" style="font-size:12.5px">Forgot password?</a>
      </div>
      ${btn("Sign in", { v: "primary", s: "lg", block: true, icR: "arrow-right" })}
      <div class="auth-note" style="margin-top:2px">${icon("shield", 15, 1.9)}<span>Your workspace is private. Only people the owner invites can join.</span></div>
    </div>
    <div class="m-auth-rule"></div>
    <div class="m-auth-foot"><span class="sm c2">New to Taskflow? <b class="link">Create an account</b></span></div>
  </div>`;
  return mob("M01", "Sign in", "m01-sign-in", inner);
}

/* ---------- Shared mobile board background ---------- */
function mBoardBg(user = "raka", lang = "en") {
  const m = members[user];
  const mine = tasksFor(user).length;
  const tabs = [
    `<span class="m-tab on">${t(lang, "board.all")}<span class="n">${tasks.length}</span></span>`,
    `<span class="m-tab">${t(lang, "board.mine")}<span class="n">${mine}</span></span>`,
    `<span class="m-tab"><span class="sdot todo"></span>${t(lang, "qf.overdue")}<span class="n">${overdueCount(tasks)}</span></span>`
  ].join("");
  const order = ["T-014", "T-013", "T-015", "T-016", "T-017", "T-018"];
  return `
    ${mTop({ user, lang, right: `<span class="m-icon-btn" style="width:38px;height:38px">${icon("search", 18, 2)}</span>${avatar(m, "md")}` })}
    <div class="m-head">
      <div>
        <div class="kicker" style="color:var(--ink-500)">${esc(t(lang, "board.kicker"))}</div>
        <h1 class="m-title">${esc(t(lang, "board.title"))}</h1>
        <p class="m-sub">${lang === "id" ? "8 tugas aktif · 3 sedang dikerjakan · 1 terlambat" : "8 active tasks · 3 in progress · 1 overdue"}</p>
      </div>
      <span class="m-icon-btn accent" style="width:40px;height:40px;margin-top:6px" title="Filters">${icon("sliders", 18, 1.9)}</span>
    </div>
    <div class="m-tabs">${tabs}</div>
    <div class="m-cards">${order.map((id) => taskCard(taskById(id), { lang, memberView: user })).join("")}</div>
    <button type="button" class="fab" aria-label="${esc(t(lang, "action.newTask"))}">${icon("plus", 24, 2.2)}</button>
    ${bottomNav({ user, lang, active: "board" })}`;
}

function m02() {
  return mob("M02", "Board — Owner", "m02-board-owner", mBoardBg("raka", "en"));
}

/* ---------- M03 · Task — Assignee (full-screen) ---------- */
function mTaskAssigneeInner() {
  const task = taskById("T-014");
  const log = activityLog(task.id, { limit: 3 });
  return `
    ${mDetailTop({
      title: `<span class="kicker" style="color:var(--ink-500)">Task · ${task.id}</span>${badgeStatus(task.status, "en")}`,
      right: `${ibtn("link", { s: "sm", title: "Copy task link" })}${ibtn("x", { s: "sm", title: "Close" })}`
    })}
    <div class="m-detail-body">
      <div class="d-title-input" style="font-size:23px;line-height:28px;padding:9px 12px 10px">${esc(task.title)}</div>
      <div class="meta-grid" style="gap:10px 10px">
        ${mField({ label: "Status", inner: mSelect(badgeStatus(task.status, "en")) })}
        ${mField({ label: "Priority", inner: mSelect(badgePriority(task.priority, "en")) })}
        ${mField({ label: "Assignee", inner: `<div class="d-assignee-lock" style="height:46px;border-radius:12px;padding:0 9px 0 11px">${avatar("dimas", "xs")}<span>Dimas Putra</span><span class="lock">${icon("lock", 14, 2)}</span></div>` })}
        ${mField({ label: "Due date", inner: `<div class="input" style="height:46px;border-radius:12px;padding:0 10px 0 11px"><span class="lead">${icon("calendar", 16, 1.9)}</span><span class="val">${esc(fmtDate(task.due, "en"))}</span><span class="trail">${icon("chevron-down", 15, 2)}</span></div>` })}
      </div>
      <div class="helper" style="margin-top:-7px;display:flex;align-items:center;gap:6px">${icon("lock", 12, 2)}Only the owner or creator can change the assignee.</div>
      <div class="field">
        <div class="label" style="font-size:12.5px"><span>Description</span><span class="opt">Optional</span></div>
        <div class="textarea" style="min-height:80px;font-size:14px;line-height:21px">${esc(task.desc)}</div>
      </div>
      <div>
        <div class="sec-head"><span class="sec-title">Activity <span class="kicker">· 5 entries</span></span><span class="mono-xs c3">Newest first</span></div>
        ${log}
        <div class="sm-m" style="margin-top:8px;display:inline-flex;align-items:center;gap:5px;color:var(--ink-600)">${icon("chevron-down", 14, 2)} Show 2 older entries</div>
      </div>
    </div>
    <div class="m-foot">
      <div class="foot-meta">${icon("user", 14, 1.9)}<span>Created by <b>Raka Wijaya</b></span></div>
      <span class="spacer"></span>
      ${btn("Save changes", { v: "primary" })}
    </div>`;
}
function m03() {
  return mob("M03", "Task — Assignee (full-screen)", "m03-task-assignee", mTaskAssigneeInner());
}

/* ---------- M04 · Quick add sheet ---------- */
function m04() {
  const inner = `${mBoardBg("raka", "en")}
    <div class="scrim" style="background:rgba(21,19,16,.5)"></div>
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="flex items-center justify-between" style="margin-bottom:10px">
        <h3 class="m-sheet-title">New task</h3>
        ${ibtn("x", { title: "Close" })}
      </div>
      <p class="sm c2" style="margin:0 0 12px">Capture it now. You can add details later.</p>
      ${mField({ label: "Title", inner: `<div class="input m-input-48 focus"><span class="ph">What needs doing?</span></div>` })}
      <div class="meta-grid" style="margin-top:12px;gap:10px">
        ${mField({ label: "Status", inner: mSelect(badgeStatus("todo", "en")) })}
        ${mField({ label: "Priority", inner: mSelect(badgePriority("medium", "en")) })}
      </div>
      <div style="margin-top:12px">${mField({ label: "Assignee", inner: mSelect(`${avatar(null, "xs")}<span style="color:var(--ink-500)">Unassigned</span>`) })}</div>
      <div class="helper" style="margin-top:12px;display:flex;align-items:center;gap:6px">${icon("users", 13, 1.9)}Visible to everyone in Studio North</div>
      <div class="flex" style="gap:8px;margin-top:14px">
        <span style="flex:1">${btn("Cancel", { v: "secondary", s: "lg", block: true })}</span>
        <span style="flex:1.3">${btn("Add task", { v: "primary", s: "lg", block: true, ic: "plus" })}</span>
      </div>
    </div>`;
  return mob("M04", "Quick add sheet", "m04-quick-add", inner);
}

/* ---------- M05 · Filters sheet ---------- */
function m05() {
  const inner = `${mBoardBg("raka", "en")}
    <div class="scrim" style="background:rgba(21,19,16,.5)"></div>
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="flex items-center justify-between" style="margin-bottom:4px">
        <h3 class="m-sheet-title">Filters</h3>
        <span class="btn ghost sm" style="color:var(--persimmon-700)">Clear all</span>
      </div>
      <div class="m-section-label">Quick filters</div>
      <div class="m-chip-row">
        <span class="m-chip on">${icon("user", 14, 2)}Assigned to me</span>
        <span class="m-chip">${icon("pencil", 14, 2)}Created by me</span>
        <span class="m-chip on">${icon("clock", 14, 2)}Overdue</span>
        <span class="m-chip">Due today</span>
      </div>
      <div class="m-section-label">Priority</div>
      <div class="m-chip-row">
        <span class="m-chip">${badgePriority("high", "en")}</span>
        <span class="m-chip">${badgePriority("medium", "en")}</span>
        <span class="m-chip">${badgePriority("low", "en")}</span>
      </div>
      <div class="m-section-label">Assignee</div>
      <div class="m-chip-row">
        <span class="m-chip on">Anyone</span>
        <span class="m-chip">${avatar("raka", "xs")}Raka</span>
        <span class="m-chip">${avatar("maya", "xs")}Maya</span>
        <span class="m-chip">${avatar("dimas", "xs")}Dimas</span>
        <span class="m-chip">${avatar("sari", "xs")}Sari</span>
      </div>
      <div class="flex items-center justify-between" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--paper-200)">
        <span class="helper">2 of 8 active tasks match</span>
        ${btn("Show 2 tasks", { v: "primary", s: "lg" })}
      </div>
    </div>`;
  return mob("M05", "Filters sheet", "m05-filters", inner);
}

/* ---------- M06 · Status picker sheet ---------- */
function m06() {
  const inner = `${mTaskAssigneeInner()}
    <div class="scrim" style="background:rgba(21,19,16,.5)"></div>
    <div class="sheet" style="padding-bottom:22px">
      <div class="sheet-handle"></div>
      <h3 class="m-sheet-title" style="margin-bottom:10px">Status</h3>
      <div class="sheet-opt"><span class="sdot todo"></span><div><div class="ot">To do</div><div class="os">Not started yet</div></div></div>
      <div class="sheet-opt on"><span class="sdot progress"></span><div><div class="ot">In progress</div><div class="os">Someone is working on it</div></div><span class="chk">${icon("check", 18, 2.4)}</span></div>
      <div class="sheet-opt"><span class="sdot done"></span><div><div class="ot">Done</div><div class="os">Work is complete</div></div></div>
      <div class="helper" style="margin-top:10px">Moving a task is saved right away and noted in its activity.</div>
    </div>`;
  return mob("M06", "Status picker sheet", "m06-status-picker", inner);
}

/* ---------- M07 · Members — Owner ---------- */
function m07() {
  const rows = memberList.map((m) => `<div class="m-panel-row">
      ${avatar(m, "lg")}
      <div style="flex:1;min-width:0">
        <div class="flex items-center" style="gap:6px"><span style="font-size:14px;line-height:20px;font-weight:600;color:var(--ink-900)">${esc(m.name)}</span>${m.key === "raka" ? `<span class="pill-note accent" style="height:18px;padding:0 6px;font-size:10px">You</span>` : ""}</div>
        <div class="sm c3 truncate" style="margin-top:1px">${esc(m.email)}</div>
      </div>
      ${m.role === "owner" ? `<span class="badge accent">${icon("key", 11, 2.2)}Owner</span>` : `<span class="badge neutral">Member</span>${ibtn("more-horizontal", { s: "sm", cls: "disabled" })}`}
    </div>`).join("");
  const inner = `
    ${mDetailTop({ title: `<span class="kicker" style="color:var(--ink-500)">Studio North · Team</span>`, right: ibtn("plus", { cls: "outline", s: "sm", title: "Invite member" }) })}
    <div class="m-head" style="padding-top:12px">
      <div>
        <div class="kicker" style="color:var(--ink-500)">${esc(t("en", "members.kicker"))}</div>
        <h1 class="m-title">Members</h1>
        <p class="m-sub">5 people work here. Only you can invite or remove them.</p>
      </div>
    </div>
    <div style="padding:14px 16px 96px;display:flex;flex-direction:column;gap:14px">
      <div class="m-panel">${rows}</div>
      <div class="m-section-label" style="margin:4px 0 -4px">Pending invitation · 1</div>
      <div class="m-panel">
        <div class="m-panel-row" style="align-items:flex-start">
          <span class="tile amber" style="width:36px;height:36px;border-radius:10px">${icon("mail", 17, 1.9)}</span>
          <div style="flex:1;min-width:0">
            <div class="ui-m" style="font-weight:600;color:var(--ink-900);font-size:13.5px">${esc(pendingInvite.email)}</div>
            <div class="sm c3" style="margin-top:2px;font-size:12px">Invited 2 days ago · Expires Fri, 25 Dec 2026</div>
            <div class="flex" style="gap:8px;margin-top:9px">${btn("Resend", { v: "secondary", s: "sm", ic: "refresh" })}${btn("Revoke", { v: "ghost", s: "sm" })}</div>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:8px">${btn("Invite member", { v: "primary", s: "lg", block: true, ic: "plus" })}</div>
    </div>
    ${bottomNav({ user: "raka", lang: "en", active: "members" })}`;
  return mob("M07", "Members — Owner", "m07-members-owner", inner);
}

/* ---------- M08 · Trash — Owner ---------- */
function m08() {
  const rows = trashItems.map((it) => `<div class="m-panel-row" style="align-items:flex-start;padding:13px 12px">
      <span class="tile danger" style="width:36px;height:36px;border-radius:10px">${icon("trash", 17, 1.8)}</span>
      <div style="flex:1;min-width:0">
        <div style="font-size:14px;line-height:20px;font-weight:500;color:var(--ink-900)">${esc(it.title)}</div>
        <div class="sm c3" style="margin-top:3px;font-size:12px">Deleted by ${esc(members[it.deletedBy].name.split(" ")[0])} · ${esc(it.when.en)} · ${it.id}</div>
        <div class="flex" style="gap:8px;margin-top:10px">
          ${btn("Restore", { v: "secondary", s: "sm", ic: "rotate-ccw" })}
          ${btn("Delete permanently", { v: "danger-soft", s: "sm", ic: "trash" })}
        </div>
      </div>
    </div>`).join("");
  const inner = `
    ${mDetailTop({ title: `<span class="kicker" style="color:var(--ink-500)">Studio North · Owner only</span>`, right: `<span class="pill-note red" style="height:22px">${icon("lock", 11, 2.2)}Only you</span>` })}
    <div class="m-head" style="padding-top:12px">
      <div>
        <div class="kicker" style="color:var(--persimmon-700)">${esc(t("en", "trash.kicker"))}</div>
        <h1 class="m-title">Trash</h1>
        <p class="m-sub">Deleted tasks stay here until you restore them or remove them for good.</p>
      </div>
    </div>
    <div style="padding:14px 16px 96px;display:flex;flex-direction:column;gap:12px">
      <div class="m-section-label" style="margin:0">Deleted tasks · 2</div>
      <div class="m-panel">${rows}</div>
      <div class="ro-note" style="margin-top:2px">${icon("shield", 16, 1.9)}<span><b style="color:var(--ink-900)">Restoring is safe.</b> A restored task returns to the board for everyone. Permanent delete removes the task and its history for good.</span></div>
    </div>
    ${bottomNav({ user: "raka", lang: "en", active: "trash" })}`;
  return mob("M08", "Trash — Owner", "m08-trash-owner", inner);
}

/* ---------- M09 · Task — Read-only ---------- */
function m09() {
  const task = taskById("T-014");
  const info = { date: fmtDate(task.due, "en") };
  const facts = `<div class="facts">
    <div class="fgrid">
      <div class="fact"><div class="fk">Status</div><div class="fv">${badgeStatus(task.status, "en")}</div></div>
      <div class="fact"><div class="fk">Priority</div><div class="fv">${badgePriority(task.priority, "en")}</div></div>
      <div class="fact"><div class="fk">Assignee</div><div class="fv">${avatar("dimas", "xs")}<span>Dimas Putra</span></div></div>
      <div class="fact"><div class="fk">Due date</div><div class="fv">${icon("calendar", 15, 1.9)}<span>${esc(info.date)}</span></div></div>
    </div>
  </div>`;
  const inner = `
    ${mDetailTop({ title: `<span class="kicker" style="color:var(--ink-500)">Task · ${task.id}</span>${badgeStatus(task.status, "en")}`, right: `${ibtn("link", { s: "sm", title: "Copy task link" })}${ibtn("x", { s: "sm", title: "Close" })}` })}
    <div class="m-detail-body">
      <h2 class="d-title-ro" style="font-size:24px;line-height:29px">${esc(task.title)}</h2>
      ${facts}
      <div>
        <div class="sec-head"><span class="sec-title">Description</span></div>
        <p class="body" style="margin:0;font-size:14px;line-height:22px;color:var(--ink-600)">${esc(task.desc)}</p>
      </div>
      <div>
        <div class="sec-head"><span class="sec-title">Activity <span class="kicker">· 5 entries</span></span><span class="mono-xs c3">Newest first</span></div>
        ${activityLog(task.id, { limit: 2 })}
        <div class="sm-m" style="margin-top:8px;display:inline-flex;align-items:center;gap:5px;color:var(--ink-600)">${icon("chevron-down", 14, 2)} Show 3 older entries</div>
      </div>
    </div>
    <div class="m-foot" style="align-items:flex-start">
      <div class="ro-note" style="flex:1;background:var(--paper-150)">${icon("eye", 16, 1.9)}<span><b style="color:var(--ink-900)">Read-only for you.</b> Only the owner, the task's creator, or its assignee can change it.</span></div>
    </div>`;
  return mob("M09", "Task — Read-only", "m09-task-readonly", inner);
}

export const tabletScreens = [t01(), t02(), t03(), t04()];
export const mobileScreens = [m01(), m02(), m03(), m04(), m05(), m06(), m07(), m08(), m09()];
