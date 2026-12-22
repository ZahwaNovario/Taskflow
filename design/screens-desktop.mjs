// Taskflow design kit — Desktop frames (1440 × 900), D01..D26.
import { t, members, memberList, tasks, taskById, pendingInvite, trashItems, statusLabel, priorityLabel, fmtDate, TODAY, canEditTask } from "./data.mjs";
import { esc, icon, logo, avatar, badgeStatus, badgePriority, dueChip, btn, ibtn, seg, langSwitch, chip, pill, dotSep, taskCard } from "./ui.mjs";
import {
  desktopFrame, sidebar, pageHead, boardHead, viewToolbar, boardColumns, listHead, listRows, headActions,
  taskDrawer, filterTasks, liveMeta, activityLog, stateCenter
} from "./shell.mjs";

const T = (s, lang = "en") => t(lang, s);
const size = { w: 1440, h: 900 };

function brandPanel() {
  return `<div class="auth-brand">
    <div class="grid-lines"></div>
    <div class="on-dark" style="position:relative">${logo("", { href: "index.html" })}</div>
    <div class="stamp">Small teams<br>Clear work<br>Est. 2026</div>
    <div class="hero">
      <div class="kicker" style="color:var(--persimmon-400)">Taskflow for small studios</div>
      <h1 class="display t-hero" style="color:var(--paper-50);margin-top:18px;max-width:480px">A calmer way to keep small teams <em class="italic" style="color:var(--persimmon-400)">in motion.</em></h1>
      <p class="lede">One clear place to capture work, assign it, and see it through — without the ceremony of a big project tool.</p>
    </div>
    <div class="specimen">
      <div class="tag">On the desk</div>
      ${taskCard(taskById("T-014"), { lang: "en" })}
    </div>
    <div class="foot"><span>Studio North · 5 members</span><span>Editorial Desk · v1.0</span></div>
  </div>`;
}

function authFrame({ id, title, brand = true, main, card }) {
  return `<div class="frame" data-screen="${id}" data-title="${esc(title)}" style="width:1440px;height:900px"><div class="auth-wrap">
    ${brand ? brandPanel() : ""}
    <div class="auth-main">
      <div class="auth-top">${langSwitch("en")}</div>
      <div class="auth-card">${card}</div>
    </div>
  </div></div>`;
}

function field({ label, value = "", ph = "", lead = "", trail = "", state = "", helper = "", helperCls = "", type = "text", right = "" }) {
  return `<div class="field">
    <div class="label"><span>${label}</span>${right}</div>
    <div class="input ${state}">${lead ? `<span class="lead">${icon(lead, 16, 1.9)}</span>` : ""}${value ? `<span class="val">${value}</span>` : `<span class="ph">${ph}</span>`}${trail ? `<span class="trail">${trail}</span>` : ""}</div>
    ${helper ? `<div class="helper ${helperCls}">${helper}</div>` : ""}
  </div>`;
}

/* ---------------- Auth & onboarding ---------------- */
function d01() {
  const card = `
    <div class="card-kicker"><span class="kicker" style="color:var(--persimmon-700)">Welcome back</span></div>
    <h2 class="display t-d3 title">Sign in to your desk.</h2>
    <p class="body sub" style="margin-bottom:0">Pick up where your team left off. Use the email you signed up with.</p>
    <div class="form">
      ${field({ label: "Email address", ph: "you@studio.co", lead: "mail" })}
      ${field({ label: "Password", ph: "Enter your password", lead: "lock", trail: icon("eye", 16, 1.9), right: `<a class="sm-m link" href="#forgot-password">Forgot password?</a>` })}
      <div class="row-between">
        <span class="check on"><span class="box">${icon("check", 12, 2.8)}</span>Remember me for 30 days</span>
      </div>
      ${btn("Sign in", { v: "primary", s: "lg", block: true, icR: "arrow-right" })}
      <div class="auth-note">${icon("shield", 15, 1.9)}<span>Your workspace is private. Only people the owner invites can join.</span></div>
    </div>
    <div class="auth-alt">New to Taskflow? <b>Create an account</b></div>`;
  return { id: "D01", slug: "d01-sign-in", title: "D01 · Sign in", group: "auth", ...size, html: authFrame({ id: "D01", title: "D01 · Sign in", card }) };
}

function d02() {
  const card = `
    <div class="card-kicker"><span class="kicker" style="color:var(--persimmon-700)">Get started</span></div>
    <h2 class="display t-d3 title">Make room for better work.</h2>
    <p class="body sub" style="margin-bottom:0">Create your account. It takes about a minute — naming your workspace comes next.</p>
    <div class="form">
      ${field({ label: "Full name", ph: "Raka Wijaya", lead: "user" })}
      ${field({ label: "Work email", ph: "you@studio.co", lead: "mail" })}
      ${field({ label: "Password", ph: "At least 8 characters", lead: "lock", trail: icon("eye", 16, 1.9), helper: "Use 8 characters or more. A short phrase works well." })}
      ${btn("Create account", { v: "primary", s: "lg", block: true, icR: "arrow-right" })}
      <div class="auth-note">${icon("mail", 15, 1.9)}<span>We'll send a verification link to your inbox before you set up a workspace.</span></div>
    </div>
    <div class="auth-alt">Already have an account? <span class="link">Sign in</span></div>`;
  return { id: "D02", slug: "d02-create-account", title: "D02 · Create account", group: "auth", ...size, html: authFrame({ id: "D02", title: "D02 · Create account", card }) };
}

function d03() {
  const html = `<div class="frame" data-screen="D03" data-title="D03 · Check your email" style="width:1440px;height:900px"><div class="center-page">
    <div class="corner-logo">${logo("", { href: "index.html" })}</div>
    <div class="corner-right">${langSwitch("en")}</div>
    <div class="auth-card" style="width:480px;text-align:left">
      <div class="tile accent lg" style="width:56px;height:56px;border-radius:16px">${icon("mail", 26, 1.8)}</div>
      <div class="kicker" style="margin-top:20px;color:var(--persimmon-700)">One more step</div>
      <h2 class="display t-d3" style="margin-top:8px">Check your inbox.</h2>
      <p class="body" style="margin:10px 0 0">We sent a verification link to <b style="color:var(--ink-900)">raka@studionorth.co</b>. Open it to activate your account, then come back to name your workspace.</p>
      <div style="margin-top:22px;display:flex;flex-direction:column;gap:10px">
        ${btn("Resend verification email", { v: "primary", s: "lg", block: true, ic: "refresh" })}
        ${btn("Use a different email", { v: "secondary", s: "lg", block: true })}
      </div>
      <div class="auth-note" style="margin-top:18px">${icon("info", 15, 1.9)}<span>Can't find it? Check spam or promotions. Links can take a minute to arrive.</span></div>
    </div>
    <div class="foot-note">Taskflow · Your tasks stay private to your workspace</div>
  </div></div>`;
  return { id: "D03", slug: "d03-check-email", title: "D03 · Check your email", group: "auth", ...size, html };
}

function d04() {
  const html = `<div class="frame" data-screen="D04" data-title="D04 · Create workspace" style="width:1440px;height:900px"><div class="center-page">
    <div class="corner-logo">${logo("", { href: "index.html" })}</div>
    <div class="corner-right">${langSwitch("en")}</div>
    <div class="auth-card" style="width:520px">
      <div class="stepper-row">
        <div class="auth-steps">
          <span class="st"><span class="n">${icon("check", 11, 2.6)}</span>Verify email</span>
          <span class="ln"></span>
          <span class="st on"><span class="n">2</span>Workspace</span>
        </div>
        <span class="kicker">Step 2 of 2</span>
      </div>
      <div class="spec-rule"></div>
      <div class="kicker" style="color:var(--persimmon-700)">Set up your workspace</div>
      <h2 class="display t-d3" style="margin-top:8px">Name your studio's desk.</h2>
      <p class="body" style="margin:10px 0 0">This is where your team's tasks will live. You can rename it later in Settings.</p>
      <div class="form">
        ${field({ label: "Workspace name", value: "Studio North", state: "focus", helper: "1–80 characters · You can change this later.", helperCls: "" })}
        <div class="invite-people">${avatar("raka", "sm")}<span class="who"><b>Raka Wijaya</b> · You'll be the owner</span><span class="spacer"></span><span class="kicker" style="font-size:10px">raka@studionorth.co</span></div>
        ${btn("Create workspace", { v: "primary", s: "lg", block: true, icR: "arrow-right" })}
        <div class="auth-note">${icon("users", 15, 1.9)}<span>Next, invite a teammate or add your first task to the board.</span></div>
      </div>
    </div>
    <div class="foot-note">Step 2 of 2 · Workspace setup</div>
  </div></div>`;
  return { id: "D04", slug: "d04-create-workspace", title: "D04 · Create workspace", group: "auth", ...size, html };
}

function d05() {
  const people = ["raka", "maya", "dimas", "sari"].map((k) => avatar(k, "sm")).join("");
  const html = `<div class="frame" data-screen="D05" data-title="D05 · Accept invitation" style="width:1440px;height:900px"><div class="center-page">
    <div class="corner-logo">${logo("", { href: "index.html" })}</div>
    <div class="corner-right">${langSwitch("en")}</div>
    <div class="auth-card" style="width:500px">
      <div class="invite-crest">S</div>
      <div class="kicker" style="margin-top:18px;color:var(--persimmon-700)">You're invited</div>
      <h2 class="display t-d3" style="margin-top:8px">Join Studio North on Taskflow.</h2>
      <p class="body" style="margin:10px 0 0"><b style="color:var(--ink-900)">Raka Wijaya</b> invited <b style="color:var(--ink-900)">nina@studionorth.co</b> to join Studio North as a Member. Accept to see every task and start creating your own.</p>
      <div class="invite-people" style="margin-top:18px">
        <span class="flex items-center" style="gap:-6px">${people}</span>
        <span class="who"><b>Raka, Maya, Dimas</b> and 2 more already work here.</span>
      </div>
      <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px">
        ${btn("Sign in to accept", { v: "primary", s: "lg", block: true, icR: "arrow-right" })}
        ${btn("Create an account", { v: "secondary", s: "lg", block: true })}
      </div>
      <div class="auth-note" style="margin-top:16px">${icon("info", 15, 1.9)}<span>Use the email this invitation was sent to. The link works once and expires in 7 days.</span></div>
    </div>
    <div class="foot-note">Invitation for nina@studionorth.co · Expires Fri, 25 Dec 2026</div>
  </div></div>`;
  return { id: "D05", slug: "d05-accept-invite", title: "D05 · Accept invitation", group: "auth", ...size, html };
}

/* ---------------- Board & list ---------------- */
function boardFrame({ id, title, user = "raka", lang = "en", scope = "all", quick = null, list = tasks, emptyText = "Nothing here with these filters.", showActions = true, wsMeta = null, myCount = null, overlay = "", showLive = true, kickerLive = true, contentOverride = null, toolbarOverride = null, headOverride = null, subtitle = null }) {
  const actions = headActions(lang, { newTask: showActions, search: showActions });
  const head = headOverride || pageHead({
    kicker: `${kickerLive ? '<span class="live-dot"></span>' : ""}${esc(T("board.kicker", lang))}`,
    title: T("board.title", lang),
    sub: subtitle || "",
    actions
  });
  const toolbar = toolbarOverride !== null ? toolbarOverride : viewToolbar({ user, lang, scope, quick, filterCount: scope === "mine" ? 1 : 0, showLive });
  const content = contentOverride !== null
    ? contentOverride
    : boardColumns({ user, lang, list, emptyText, addLabels: { todo: "Add task to To do", in_progress: "Add task to In progress", done: "Add task to Done" } });
  return desktopFrame({ id, title, ...size, user, lang, active: "board", head, toolbar, content, overlay, wsMeta, myCount });
}

function d06() {
  return { id: "D06", slug: "d06-board-owner", title: "D06 · Board — Owner", group: "desktop", ...size, html: boardFrame({ id: "D06", title: "D06 · Board — Owner", user: "raka" }) };
}
function d07() {
  return { id: "D07", slug: "d07-board-member", title: "D07 · Board — Member", group: "desktop", ...size, html: boardFrame({ id: "D07", title: "D07 · Board — Member", user: "maya" }) };
}
function d08() {
  const list = filterTasks(tasks, { user: "raka", scope: "mine", quick: "overdue" });
  return { id: "D08", slug: "d08-board-filtered", title: "D08 · Board — My tasks + Overdue", group: "desktop", ...size, html: boardFrame({ id: "D08", title: "D08 · Board — My tasks + Overdue", user: "raka", scope: "mine", quick: "overdue", list, emptyText: "Nothing here with these filters." }) };
}

function d09() {
  const head = listHead({ lang: "en", actions: headActions("en") });
  const toolbar = viewToolbar({ user: "raka", lang: "en", scope: "all", quick: null, filterCount: 0 });
  const content = `<div style="padding:0 32px 22px">${listRows({ user: "raka", lang: "en", list: tasks })}</div>`;
  return { id: "D09", slug: "d09-list-owner", title: "D09 · List — Owner", group: "desktop", ...size, html: desktopFrame({ id: "D09", title: "D09 · List — Owner", ...size, user: "raka", lang: "en", active: "list", head, toolbar, content }) };
}

function d10() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.42)"></div>
  <div class="popover qa-pop" style="top:74px;right:32px">
    <div class="kicker" style="color:var(--persimmon-700)">Quick add</div>
    <h3 class="display t-d4" style="margin:4px 0 12px">Add a task</h3>
    <div class="field">
      <div class="label">Title</div>
      <div class="input focus"><span class="val">Print the new business cards for the studio</span></div>
      <div class="helper">Keep it short. Everyone in Studio North will see it right away.</div>
    </div>
    <div class="qa-selects" style="margin-top:12px">
      <div class="select"><span class="val">${badgeStatus("todo", "en")}</span><span class="chev">${icon("chevron-down", 14, 2)}</span></div>
      <div class="select"><span class="val">${badgePriority("medium", "en")}</span><span class="chev">${icon("chevron-down", 14, 2)}</span></div>
      <div class="select"><span class="val">${avatar(null, "xs")}<span>Unassigned</span></span><span class="chev">${icon("chevron-down", 14, 2)}</span></div>
    </div>
    <div class="flex items-center justify-between" style="margin-top:14px">
      <span class="kicker" style="letter-spacing:.06em">Press ↵ to add</span>
      <div class="flex items-center gap-2">${btn("Cancel", { v: "ghost", s: "sm" })}${btn("Add task", { v: "primary", s: "sm", ic: "plus" })}</div>
    </div>
  </div>`;
  return { id: "D10", slug: "d10-quick-add", title: "D10 · Quick add — Board", group: "desktop", ...size, html: boardFrame({ id: "D10", title: "D10 · Quick add — Board", user: "raka", overlay }) };
}

/* ---------------- Task frames ---------------- */
function taskFrame({ id, title, viewer, taskId = "T-014", overlayExtra = "" }) {
  const task = taskById(taskId);
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.46)"></div>${taskDrawer({ task, viewer, lang: "en" })}${overlayExtra}`;
  return boardFrame({ id, title, user: viewer, overlay, showLive: false });
}
function d11() {
  return { id: "D11", slug: "d11-task-owner", title: "D11 · Task — Owner / Creator", group: "desktop", ...size, html: taskFrame({ id: "D11", title: "D11 · Task — Owner / Creator", viewer: "raka" }) };
}
function d12() {
  return { id: "D12", slug: "d12-task-assignee", title: "D12 · Task — Assignee", group: "desktop", ...size, html: taskFrame({ id: "D12", title: "D12 · Task — Assignee", viewer: "dimas" }) };
}
function d13() {
  return { id: "D13", slug: "d13-task-readonly", title: "D13 · Task — Read-only", group: "desktop", ...size, html: taskFrame({ id: "D13", title: "D13 · Task — Read-only", viewer: "sari" }) };
}

function dialogMarkup({ iconName = "alert-triangle", tone = "danger", kicker = "", title, body, foot, wide = false }) {
  return `<div class="dialog-wrap"><div class="dialog${wide ? " wide" : ""}">
    <div class="dialog-icon ${tone}">${icon(iconName, 21, 1.9)}</div>
    ${kicker ? `<div class="kicker">${kicker}</div>` : ""}
    <h3 class="dialog-title" style="${kicker ? "margin-top:6px" : ""}">${title}</h3>
    <div class="dialog-body">${body}</div>
    <div class="dialog-foot">${foot}</div>
  </div></div>`;
}

function d14() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.62)"></div>
  <div class="dialog-wrap"><div class="dialog wide" style="width:600px;padding:26px 28px 22px">
    <div class="flex items-start justify-between gap-4">
      <div><div class="kicker" style="color:var(--persimmon-700)">New task</div><h3 class="dialog-title" style="margin-top:6px">Create a task</h3></div>
      ${ibtn("x", { title: "Close" })}
    </div>
    <div style="margin-top:18px;display:flex;flex-direction:column;gap:14px">
      ${field({ label: "Title", value: "Prepare the lighting kit for the product shoot", state: "focus", helper: "1–120 characters." })}
      <div class="field"><div class="label"><span>Description</span><span class="opt">Optional</span></div><div class="textarea" style="min-height:84px;color:var(--ink-400)">What needs to happen? Add the context a teammate will need.</div></div>
      <div class="meta-grid">
        <div class="field"><div class="label">Status</div><div class="select"><span class="val">${badgeStatus("todo", "en")}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div></div>
        <div class="field"><div class="label">Priority</div><div class="select"><span class="val">${badgePriority("medium", "en")}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div></div>
        <div class="field"><div class="label">Assignee</div><div class="select"><span class="val">${avatar(null, "xs")}<span style="color:var(--ink-500)">Unassigned</span></span><span class="chev">${icon("chevron-down", 15, 2)}</span></div></div>
        <div class="field"><div class="label">Due date</div><div class="input"><span class="lead">${icon("calendar", 16, 1.9)}</span><span class="ph">Pick a date</span><span class="trail">${icon("chevron-down", 15, 2)}</span></div></div>
      </div>
    </div>
    <div class="dialog-foot" style="margin-top:20px"><span class="foot-meta left">${icon("users", 14, 1.9)}Visible to everyone in Studio North</span>${btn("Cancel", { v: "secondary" })}${btn("Create task", { v: "primary", ic: "plus" })}</div>
  </div></div>`;
  return { id: "D14", slug: "d14-create-task", title: "D14 · Create task dialog", group: "desktop", ...size, html: boardFrame({ id: "D14", title: "D14 · Create task dialog", user: "raka", overlay, showLive: false }) };
}

function d15() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.62)"></div>${dialogMarkup({
    iconName: "trash", tone: "danger", kicker: "Delete task",
    title: "Move this task to Trash?",
    body: `<b>“Review homepage wireframes before the client call”</b> will disappear from the board for everyone in Studio North. You can restore it from Trash at any time.`,
    foot: `${btn("Cancel", { v: "secondary" })}${btn("Move to Trash", { v: "danger", ic: "trash" })}`
  })}`;
  return { id: "D15", slug: "d15-confirm-trash", title: "D15 · Confirm move to Trash", group: "desktop", ...size, html: boardFrame({ id: "D15", title: "D15 · Confirm move to Trash", user: "raka", overlay, showLive: false }) };
}

/* ---------------- Trash ---------------- */
function trashContent(lang = "en") {
  const rows = trashItems.map((it) => {
    const who = members[it.deletedBy];
    return `<div class="trash-row">
      <span class="tile danger">${icon("trash", 19, 1.8)}</span>
      <div style="min-width:0;flex:1">
        <div class="tt">${esc(it.title)}</div>
        <div class="tm">${esc(T("trash.deletedBy", lang))} <b>${esc(who.name)}</b> ${dotSep} ${esc(it.when[lang])} <span class="mono-s" style="color:var(--ink-500);margin-left:6px">${it.id}</span></div>
      </div>
      <div class="trash-actions">
        ${btn(esc(T("trash.restore", lang)), { v: "secondary", ic: "rotate-ccw" })}
        ${btn(esc(T("trash.delete", lang)), { v: "danger-soft", ic: "trash" })}
      </div>
    </div>`;
  }).join("");
  return `<div style="padding:0 32px 24px">
    <div class="trash-list">
      <div class="trow head" style="grid-template-columns:minmax(0,1fr) auto;display:grid"><div>${lang === "id" ? "Tugas terhapus" : "Deleted task"} ${dotSep} 2</div><div>${lang === "id" ? "Tindakan" : "Actions"}</div></div>
      ${rows}
    </div>
    <div class="ro-note" style="margin-top:14px;max-width:680px">${icon("shield", 16, 1.9)}<span><b style="color:var(--ink-900)">Restoring is safe.</b> A restored task returns to the board for everyone and is noted in its activity log. Deleting permanently removes the task and its history — that part can't be undone.</span></div>
  </div>`;
}

function trashHead(lang = "en") {
  return pageHead({ kicker: `${esc(T("trash.kicker", lang))}`, title: esc(T("trash.title", lang)), sub: esc(T("trash.sub", lang)), actions: pill(esc(lang === "id" ? "Khusus pemilik" : "Owner only"), "accent", "lock") });
}

function d16() {
  return { id: "D16", slug: "d16-trash-owner", title: "D16 · Trash — Owner", group: "desktop", ...size, html: desktopFrame({ id: "D16", title: "D16 · Trash — Owner", ...size, user: "raka", lang: "en", active: "trash", head: trashHead("en"), toolbar: "", content: trashContent("en") }) };
}

function d17() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.62)"></div>${dialogMarkup({
    iconName: "alert-triangle", tone: "danger", kicker: "Permanent delete",
    title: "Delete permanently?",
    body: `This will permanently delete <b>“Book the studio for the quarterly planning offsite”</b> and its entire activity history. <b>This can't be undone.</b>`,
    foot: `${btn("Cancel", { v: "secondary" })}${btn("Delete permanently", { v: "danger", ic: "trash" })}`
  })}`;
  return { id: "D17", slug: "d17-confirm-permanent", title: "D17 · Confirm permanent delete", group: "desktop", ...size, html: desktopFrame({ id: "D17", title: "D17 · Confirm permanent delete", ...size, user: "raka", lang: "en", active: "trash", head: trashHead("en"), toolbar: "", content: trashContent("en"), overlay }) };
}

/* ---------------- Members ---------------- */
function roleCards() {
  return `<div class="role-cards">
    <div class="role-card">
      <div class="rt"><span class="tile accent" style="width:28px;height:28px;border-radius:8px">${icon("key", 15, 2)}</span>Owner</div>
      <ul><li>Edit, assign, or delete any task</li><li>Restore and permanently delete from Trash</li><li>Invite, revoke, and remove members</li><li>Rename the workspace</li></ul>
    </div>
    <div class="role-card">
      <div class="rt"><span class="tile" style="width:28px;height:28px;border-radius:8px">${icon("users", 15, 2)}</span>Member</div>
      <ul><li>Create tasks and see every active task</li><li>Edit tasks they created or are assigned to</li><li>Delete their own tasks to Trash</li><li>Can't see Trash or manage people</li></ul>
    </div>
  </div>`;
}

function membersOwnerContent() {
  const rows = memberList.map((m) => {
    const isOwner = m.role === "owner";
    return `<div class="mem-row mem-grid">
      <div class="mem-person">${avatar(m, "lg")}<div><div class="nm">${esc(m.name)}${m.key === "raka" ? `<span class="pill-note accent" style="height:20px;padding:0 7px;font-size:10.5px">You</span>` : ""}</div></div></div>
      <div>${isOwner ? `<span class="badge accent">${icon("key", 11, 2.2)}Owner</span>` : `<span class="badge neutral">Member</span>`}</div>
      <div class="mem-mail">${esc(m.email)}</div>
      <div style="display:flex;justify-content:flex-end">${isOwner ? ibtn("lock", { s: "sm", cls: "disabled", title: "The owner can't be removed" }) : ibtn("more-horizontal", { s: "sm", title: "Member actions" })}</div>
    </div>`;
  }).join("");
  return `<div style="padding:0 32px 24px">
    <div class="mem-sec-head" style="margin-top:0"><div class="flex items-center gap-2"><span class="sec-title">Members</span><span class="kicker">· 5 people · 1 owner</span></div><span class="kicker">Owners see email addresses</span></div>
    <div class="mem-list">
      <div class="mem-row head mem-grid"><div>Member</div><div>Role</div><div>Email</div><div></div></div>
      ${rows}
    </div>
    <div class="mem-sec-head"><div class="flex items-center gap-2"><span class="sec-title">Pending invitations</span><span class="kicker">· 1</span></div><span class="kicker">Expires after 7 days</span></div>
    <div class="invite-card">
      <span class="tile amber">${icon("mail", 19, 1.8)}</span>
      <div style="flex:1;min-width:0"><div class="ui-m" style="font-weight:600;color:var(--ink-900)">${esc(pendingInvite.email)}</div><div class="sm c3" style="margin-top:2px">Invited 2 days ago ${dotSep} Expires Fri, 25 Dec 2026</div></div>
      ${btn("Resend", { v: "secondary", s: "sm", ic: "refresh" })}
      ${btn("Revoke", { v: "ghost", s: "sm" })}
    </div>
    <div class="mem-sec-head"><div class="flex items-center gap-2"><span class="sec-title">What each role can do</span></div><span class="kicker">From docs/permissions.md</span></div>
    ${roleCards()}
  </div>`;
}

function membersHead(owner = true) {
  return pageHead({
    kicker: esc(T("members.kicker")), title: "Members",
    sub: owner ? "5 people work here. Invite teammates and decide who keeps access to Studio North." : "5 people work here. This is who's on the team — only the owner can manage access.",
    actions: owner ? btn("Invite member", { v: "primary", ic: "plus" }) : pill("View only", "", "eye")
  });
}

function d18() {
  return { id: "D18", slug: "d18-members-owner", title: "D18 · Members — Owner", group: "desktop", ...size, html: desktopFrame({ id: "D18", title: "D18 · Members — Owner", ...size, user: "raka", lang: "en", active: "members", head: membersHead(true), toolbar: "", content: membersOwnerContent() }) };
}

function d26() {
  const rows = memberList.map((m) => {
    const isOwner = m.role === "owner";
    return `<div class="mem-row mem-grid" style="grid-template-columns:minmax(0,1fr) 132px">
      <div class="mem-person">${avatar(m, "lg")}<div><div class="nm">${esc(m.name)}${m.key === "maya" ? `<span class="pill-note accent" style="height:20px;padding:0 7px;font-size:10.5px">You</span>` : ""}</div></div></div>
      <div>${isOwner ? `<span class="badge accent">${icon("key", 11, 2.2)}Owner</span>` : `<span class="badge neutral">Member</span>`}</div>
    </div>`;
  }).join("");
  const content = `<div style="padding:0 32px 24px">
    <div class="ro-note" style="max-width:720px;margin-bottom:16px">${icon("eye", 16, 1.9)}<span><b style="color:var(--ink-900)">View only.</b> Only the owner can invite people, remove members, or rename the workspace. You can see who's on the team, their roles, and how each role works.</span></div>
    <div class="mem-sec-head" style="margin-top:0"><div class="flex items-center gap-2"><span class="sec-title">Members</span><span class="kicker">· 5 people</span></div></div>
    <div class="mem-list">
      <div class="mem-row head mem-grid" style="grid-template-columns:minmax(0,1fr) 132px"><div>Member</div><div>Role</div></div>
      ${rows}
    </div>
    <div class="mem-sec-head"><div class="flex items-center gap-2"><span class="sec-title">What each role can do</span></div></div>
    ${roleCards()}
  </div>`;
  return { id: "D26", slug: "d26-members-member", title: "D26 · Members — Member", group: "desktop", ...size, html: desktopFrame({ id: "D26", title: "D26 · Members — Member", ...size, user: "maya", lang: "en", active: "members", head: membersHead(false), toolbar: "", content }) };
}

function d19() {
  const overlay = `<div class="scrim" style="background:rgba(21,19,16,.62)"></div>
  <div class="dialog-wrap"><div class="dialog" style="width:500px;padding:26px 26px 22px">
    <div class="flex items-start justify-between gap-4">
      <div class="dialog-icon accent" style="margin-bottom:0">${icon("mail", 21, 1.9)}</div>
      ${ibtn("x", { title: "Close" })}
    </div>
    <div class="kicker" style="margin-top:16px">Members</div>
    <h3 class="dialog-title" style="margin-top:6px">Invite a teammate</h3>
    <div class="dialog-body">We'll email them a single-use link to join Studio North. It expires in 7 days and only works with the address you enter.</div>
    <div style="margin-top:18px;display:flex;flex-direction:column;gap:12px">
      ${field({ label: "Email address", value: "nina@studionorth.co", lead: "mail", state: "focus", helper: "No pending invitation exists for this address yet." })}
      <div class="field"><div class="label">Role</div>
        <div class="d-assignee-lock"><span class="badge accent">Member</span><span style="color:var(--ink-600);font-weight:400">Can create tasks and edit their own</span><span class="lock">${icon("lock", 14, 2)}</span></div>
        <div class="helper">New teammates always join as Members. Only the owner can manage access.</div>
      </div>
    </div>
    <div class="dialog-foot" style="margin-top:20px">${btn("Cancel", { v: "secondary" })}${btn("Send invitation", { v: "primary", ic: "send" })}</div>
  </div></div>`;
  return { id: "D19", slug: "d19-invite-dialog", title: "D19 · Invite member dialog", group: "desktop", ...size, html: desktopFrame({ id: "D19", title: "D19 · Invite member dialog", ...size, user: "raka", lang: "en", active: "members", head: membersHead(true), toolbar: "", content: membersOwnerContent(), overlay }) };
}

/* ---------------- Settings ---------------- */
function selectBox(inner) {
  return `<div class="select"><span class="val">${inner}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div>`;
}

function d20() {
  const content = `<div class="settings-grid">
    <div class="set-stack">
      <section class="set-card">
        <div class="set-head"><span class="tile accent">${icon("folder", 19, 1.8)}</span><div><div class="ht">Workspace</div><div class="hs">The name your team sees in the sidebar and on every screen.</div></div></div>
        <div class="set-row">
          <div class="field" style="flex:1">${`<div class="label"><span>Workspace name</span><span class="opt">1–80 characters</span></div>`}<div class="input"><span class="val">Studio North</span></div></div>
          ${btn("Save name", { v: "primary" })}
        </div>
        <div class="helper" style="margin-top:8px">Only the owner can rename the workspace.</div>
      </section>
      <section class="set-card">
        <div class="set-head"><span class="tile blue">${icon("user", 19, 1.8)}</span><div><div class="ht">Profile</div><div class="hs">How you appear to teammates on tasks and in the activity log.</div></div></div>
        <div class="meta-grid">
          <div class="field"><div class="label">Display name</div><div class="input"><span class="val">Raka Wijaya</span></div></div>
          <div class="field"><div class="label">Email</div><div class="input disabled"><span class="val">raka@studionorth.co</span><span class="trail">${icon("lock", 14, 2)}</span></div></div>
        </div>
        <div class="flex items-center gap-3" style="margin-top:12px"><span class="helper">Email can't be changed from the app during the MVP.</span><span class="spacer"></span>${btn("Save profile", { v: "secondary" })}</div>
      </section>
      <section class="set-card">
        <div class="set-head"><span class="tile green">${icon("globe", 19, 1.8)}</span><div><div class="ht">Language &amp; region</div><div class="hs">Taskflow speaks English and Bahasa Indonesia. Dates and labels follow the same choice.</div></div></div>
        <div class="flex items-center gap-3">
          ${seg([{ value: "en", label: "English" }, { value: "id", label: "Bahasa Indonesia" }], "en")}
          <span class="helper">Saved to your profile and to this browser.</span>
        </div>
        <div class="flex items-center gap-2" style="margin-top:12px"><span class="kicker" style="font-size:10px">Preview</span>${badgeStatus("todo", "en")}${badgeStatus("in_progress", "en")}${badgeStatus("done", "en")}<span class="sm c3">· Tue, 22 Dec 2026</span></div>
      </section>
    </div>
    <aside style="display:flex;flex-direction:column;gap:16px">
      <div class="set-side">
        <div class="kicker">Your role</div>
        <div class="display t-d4" style="color:var(--paper-50);margin-top:6px">Owner</div>
        <p style="margin:8px 0 0;font-size:13px;line-height:20px;color:var(--ink-300)">You have full access to Studio North: every task, Trash, members, and workspace settings.</p>
        <div class="facts-dark">
          <div class="fd"><div class="k">Workspace</div><div class="v">Studio North</div></div>
          <div class="fd"><div class="k">Members</div><div class="v">5 people · 1 owner</div></div>
          <div class="fd"><div class="k">Signed in as</div><div class="v">raka@studionorth.co</div></div>
        </div>
      </div>
      <div class="side-card">
        <div class="flex items-center gap-2"><span class="tile" style="width:34px;height:34px;border-radius:10px">${icon("smartphone", 17, 1.9)}</span><div class="h3">Install Taskflow</div></div>
        <p class="sm c2" style="margin:10px 0 12px">Add Taskflow to your desktop or home screen. The MVP installs as an app but doesn't edit offline.</p>
        ${btn("Install app", { v: "secondary", s: "sm", ic: "arrow-down" })}
      </div>
    </aside>
  </div>`;
  return { id: "D20", slug: "d20-settings-owner", title: "D20 · Settings — Owner", group: "desktop", ...size, html: desktopFrame({ id: "D20", title: "D20 · Settings — Owner", ...size, user: "raka", lang: "en", active: "settings", head: pageHead({ kicker: esc(T("settings.kicker")), title: "Settings", sub: "Manage your workspace, your profile, and how Taskflow speaks to you." }), toolbar: "", content }) };
}

function d21() {
  const content = `<div class="settings-grid">
    <div class="set-stack">
      <section class="set-card">
        <div class="set-head"><span class="tile blue">${icon("user", 19, 1.8)}</span><div><div class="ht">Profile</div><div class="hs">How you appear to teammates on tasks and in the activity log.</div></div></div>
        <div class="meta-grid">
          <div class="field"><div class="label">Display name</div><div class="input"><span class="val">Maya Kusuma</span></div></div>
          <div class="field"><div class="label">Email</div><div class="input disabled"><span class="val">maya@studionorth.co</span><span class="trail">${icon("lock", 14, 2)}</span></div></div>
        </div>
        <div class="flex items-center gap-3" style="margin-top:12px"><span class="helper">Email can't be changed from the app during the MVP.</span><span class="spacer"></span>${btn("Save profile", { v: "primary" })}</div>
      </section>
      <section class="set-card">
        <div class="set-head"><span class="tile green">${icon("globe", 19, 1.8)}</span><div><div class="ht">Language &amp; region</div><div class="hs">Choose the language Taskflow uses for you. Dates and labels follow the same choice.</div></div></div>
        <div class="flex items-center gap-3">
          ${seg([{ value: "en", label: "English" }, { value: "id", label: "Bahasa Indonesia" }], "en")}
          <span class="helper">Saves to your profile and this browser.</span>
        </div>
        <div class="flex items-center gap-2" style="margin-top:12px"><span class="kicker" style="font-size:10px">Preview</span>${badgeStatus("todo", "en")}${badgeStatus("in_progress", "en")}${badgeStatus("done", "en")}<span class="sm c3">· Tue, 22 Dec 2026</span></div>
      </section>
      <section class="set-card">
        <div class="set-head"><span class="tile">${icon("folder", 19, 1.8)}</span><div><div class="ht">Workspace</div><div class="hs">Set up by your owner. You can see the name, but only the owner can change it.</div></div></div>
        <div class="d-assignee-lock" style="max-width:420px"><span style="color:var(--ink-500);font-weight:400">Workspace name</span><span style="color:var(--ink-400)">·</span><span>Studio North</span><span class="lock">${icon("lock", 14, 2)}</span></div>
        <div class="helper" style="margin-top:8px">Need a different name? Ask Raka Wijaya, the workspace owner.</div>
      </section>
    </div>
    <aside style="display:flex;flex-direction:column;gap:16px">
      <div class="set-side">
        <div class="kicker">Your role</div>
        <div class="display t-d4" style="color:var(--paper-50);margin-top:6px">Member</div>
        <p style="margin:8px 0 0;font-size:13px;line-height:20px;color:var(--ink-300)">You can create tasks, see everything on the board, and edit the tasks you created or are assigned to.</p>
        <div class="facts-dark">
          <div class="fd"><div class="k">Workspace</div><div class="v">Studio North</div></div>
          <div class="fd"><div class="k">Members</div><div class="v">5 people</div></div>
          <div class="fd"><div class="k">Signed in as</div><div class="v">maya@studionorth.co</div></div>
        </div>
      </div>
      <div class="side-card">
        <div class="flex items-center gap-3">${avatar("raka", "lg")}<div><div class="h3">Raka Wijaya</div><div class="kicker" style="font-size:10px;margin-top:2px">Workspace owner</div></div></div>
        <p class="sm c2" style="margin:12px 0 0">Ask Raka to restore a deleted task, invite a teammate, or rename the workspace. Members can't open Trash or manage people.</p>
      </div>
    </aside>
  </div>`;
  return { id: "D21", slug: "d21-profile-member", title: "D21 · Profile & language — Member", group: "desktop", ...size, html: desktopFrame({ id: "D21", title: "D21 · Profile & language — Member", ...size, user: "maya", lang: "en", active: "settings", head: pageHead({ kicker: "Studio North · Profile", title: "Profile &amp; language", sub: "Update how you appear to the team and the language Taskflow uses for you." }), toolbar: "", content }) };
}

/* ---------------- States ---------------- */
function skCard(w1 = "88%", w2 = "62%") {
  return `<div class="sk-card">
    <div class="flex items-center justify-between"><span class="sk" style="width:72px;height:22px;border-radius:999px"></span><span class="sk" style="width:58px;height:14px"></span></div>
    <div class="sk" style="height:12px;width:${w1};margin-top:14px"></div>
    <div class="sk" style="height:12px;width:${w2};margin-top:8px"></div>
    <div class="flex items-center justify-between" style="margin-top:16px;padding-top:10px;border-top:1px dashed var(--paper-200)"><span class="flex items-center gap-2"><span class="sk" style="width:22px;height:22px;border-radius:999px"></span><span class="sk" style="width:78px;height:10px"></span></span><span class="sk" style="width:34px;height:10px"></span></div>
  </div>`;
}
function d22() {
  const cols = [0, 1, 2].map((i) => `<section class="bcol">
    <div class="bcol-head" style="border-bottom-color:var(--paper-300)">
      <span class="sk" style="width:22px;height:12px"></span>
      <span class="sk" style="width:${[80, 122, 62][i]}px;height:14px"></span>
      <span class="sk" style="width:22px;height:20px;border-radius:999px"></span>
    </div>
    <div class="bcol-body">${skCard(i === 1 ? "92%" : "84%", i === 2 ? "48%" : "64%")}${skCard("76%", "54%")}</div>
  </section>`).join("");
  const content = `<div class="board">${cols}</div>`;
  const toolbar = viewToolbar({ user: "raka", lang: "en", scope: "all", quick: null, filterCount: 0, showLive: true, liveHtml: `<span class="meta"><span class="spinner" style="width:12px;height:12px;border-color:var(--ink-500);border-right-color:transparent;border-width:1.5px"></span>Loading tasks…</span>` });
  return { id: "D22", slug: "d22-board-loading", title: "D22 · Board — Loading", group: "desktop", ...size, html: boardFrame({ id: "D22", title: "D22 · Board — Loading", user: "raka", contentOverride: content, toolbarOverride: toolbar, showLive: false }) };
}

function d23() {
  const content = stateCenter({
    tone: "accent", iconName: "inbox", kicker: "A fresh workspace",
    title: "A clear desk. Let's put the first task on it.",
    body: "Capture what needs doing. You can assign it, set a due date, and move it across the board as it progresses.",
    actions: `${btn("Create your first task", { v: "primary", ic: "plus" })}${btn("Invite a teammate", { v: "secondary", ic: "users" })}`
  });
  return { id: "D23", slug: "d23-board-empty", title: "D23 · Board — Empty", group: "desktop", ...size, html: boardFrame({ id: "D23", title: "D23 · Board — Empty", user: "raka", contentOverride: content, showLive: false, wsMeta: "5 members · 0 tasks", myCount: 0 }) };
}

function d24() {
  const content = stateCenter({
    tone: "danger", iconName: "alert-triangle", kicker: "Connection lost",
    title: "We couldn't load your board.",
    body: "Your tasks are safe. Check your connection and try again — nothing was lost while you were away.",
    actions: `${btn("Try again", { v: "primary", ic: "refresh" })}${btn("Open List view", { v: "secondary", ic: "list" })}`,
    meta: "Last synced 09:41 · ERR_NETWORK · Your work is still saved"
  });
  return { id: "D24", slug: "d24-board-error", title: "D24 · Board — Error", group: "desktop", ...size, html: boardFrame({ id: "D24", title: "D24 · Board — Error", user: "raka", contentOverride: content, toolbarOverride: "", showLive: false }) };
}

/* ---------------- Indonesian board ---------------- */
function d25() {
  return { id: "D25", slug: "d25-board-id", title: "D25 · Board — Owner (Bahasa Indonesia)", group: "desktop", ...size, html: boardFrame({ id: "D25", title: "D25 · Board — Owner (Bahasa Indonesia)", user: "raka", lang: "id" }) };
}

export const desktopScreens = [d01, d02, d03, d04, d05, d06, d07, d08, d09, d10, d11, d12, d13, d14, d15, d16, d17, d18, d19, d20, d21, d22, d23, d24, d25, d26].map((fn) => fn());
