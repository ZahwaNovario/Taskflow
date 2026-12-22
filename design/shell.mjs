// Taskflow design kit — app shell, board, list, task drawer, mobile chrome.
import {
  t, members, tasks, taskById, tasksFor, authoredCount, assignedCount, overdueCount, dueTodayCount,
  statusOrder, statusLabel, priorityLabel, dueInfo, trashItems, activityFor, canEditTask, canDeleteTask, canChangeAssignee, TODAY
} from "./data.mjs";
import { esc, icon, logo, avatar, badgeStatus, badgePriority, dueChip, btn, ibtn, seg, langSwitch, chip, pill, dotSep, taskCard } from "./ui.mjs";

export function quickCounts(user) {
  return {
    assigned: tasks.filter((x) => x.assignee === user).length,
    created: authoredCount(user),
    overdue: overdueCount(tasks),
    today: dueTodayCount(tasks)
  };
}

export function filterTasks(list, { user, scope = "all", quick = null }) {
  let out = list;
  if (scope === "mine") out = out.filter((x) => x.createdBy === user || x.assignee === user);
  if (quick === "assigned") out = out.filter((x) => x.assignee === user);
  if (quick === "created") out = out.filter((x) => x.createdBy === user);
  if (quick === "overdue") out = out.filter((x) => x.status !== "done" && x.due && x.due < TODAY);
  if (quick === "today") out = out.filter((x) => x.status !== "done" && x.due === TODAY);
  return out;
}

/* ---------------- Sidebar ---------------- */
function navItem(ic, label, { active = false, count = null, hover = false, title = "" } = {}) {
  return `<div class="sb-item${active ? " on" : ""}${hover ? " hover" : ""}"${title ? ` title="${esc(title)}"` : ""}>${icon(ic, 18, 1.8)}<span class="txt">${esc(label)}</span>${count !== null ? `<span class="count">${count}</span>` : ""}</div>`;
}

export function sidebar({ user = "raka", lang = "en", active = "board", rail = false, boardCount = 8, wsMeta = null, myCount = null } = {}) {
  const m = members[user];
  const isOwner = m.role === "owner";
  const myCountFinal = myCount === null ? tasksFor(user).length : myCount;
  const nav = `<div class="sb-group"><div class="sb-label">${t(lang, "nav.workspace")}</div>
      ${navItem("columns", t(lang, "nav.board"), { active: active === "board", title: t(lang, "nav.board") })}
      ${navItem("list", t(lang, "nav.list"), { active: active === "list", title: t(lang, "nav.list") })}
      ${navItem("check-circle", t(lang, "nav.my"), { active: active === "my", count: myCountFinal, title: t(lang, "nav.my") })}
    </div>
    <div class="sb-group"><div class="sb-label">${t(lang, isOwner ? "nav.manage" : "nav.team")}</div>
      ${navItem("users", t(lang, "nav.members"), { active: active === "members", title: t(lang, "nav.members") })}
      ${isOwner ? navItem("trash", t(lang, "nav.trash"), { active: active === "trash", count: trashItems.length, title: t(lang, "nav.trash") }) : ""}
      ${navItem("sliders", t(lang, "nav.settings"), { active: active === "settings", title: t(lang, "nav.settings") })}
    </div>`;

  if (rail) {
    return `<aside class="sb rail">
      <div class="sb-top">${logo("", { href: "#board" })}</div>
      ${nav}
      <div class="sb-divider"></div>
      ${ibtn("chevron-right", { v: "dark", cls: "sb-expand", title: "Expand sidebar" })}
      <div class="sb-foot">
        ${ibtn("globe", { v: "dark", title: lang === "id" ? "Bahasa: Indonesia" : "Language: English" })}
        <div class="sb-user">${avatar(m, "sm")}<div class="meta"><div class="nm">${esc(m.name)}</div></div>${ibtn("log-out", { v: "dark", s: "sm", title: t(lang, "nav.signout") })}</div>
      </div>
    </aside>`;
  }

  return `<aside class="sb">
    <div class="sb-top">${logo("", { href: "#board" })}</div>
    <div class="sb-ws">
      <div class="kicker">Workspace</div>
      <div class="name">Studio North</div>
      <div class="meta">${wsMeta || t(lang, "ws.meta")}</div>
    </div>
    ${nav}
    <div class="sb-foot">
      <div class="sb-lang"><span class="kicker">${t(lang, "lang.label")}</span>${langSwitch(lang, { dark: true })}</div>
      <div class="sb-user">
        ${avatar(m, "sm")}
        <div><div class="nm">${esc(m.name)}</div><div class="rl">${t(lang, "role." + m.role)}</div></div>
        ${ibtn("log-out", { v: "dark", s: "sm", cls: "out", title: "Sign out" })}
      </div>
    </div>
  </aside>`;
}

/* ---------------- Page header ---------------- */
export function pageHead({ kicker, title, sub = "", actions = "" }) {
  return `<div class="page-head">
    <div>
      <div class="eyebrow">${kicker}</div>
      <h1 class="page-title">${title}</h1>
      ${sub ? `<p class="page-sub">${sub}</p>` : ""}
    </div>
    <div class="page-actions">${actions}</div>
  </div>`;
}

export function liveMeta(lang, { show = true, text = null } = {}) {
  if (!show) return "";
  return `<span class="meta"><span class="live-dot"></span>${esc(text || t(lang, "live"))}</span>`;
}

/* ---------------- Toolbar (board / list) ---------------- */
export function viewToolbar({ user, lang = "en", scope = "all", quick = null, filterCount = 0, showLive = true, right = "", liveHtml = "" }) {
  const c = quickCounts(user);
  const qchips = [
    chip(esc(t(lang, "qf.assigned")), { n: c.assigned, on: quick === "assigned", cls: "q-assigned" }),
    chip(esc(t(lang, "qf.created")), { n: c.created, on: quick === "created", cls: "q-created" }),
    chip(esc(t(lang, "qf.overdue")), { n: c.overdue, on: quick === "overdue", cls: "q-overdue" }),
    chip(esc(t(lang, "qf.today")), { n: c.today, on: quick === "today", cls: "q-today" })
  ].join("");
  const filterChip = chip(esc(t(lang, "action.filters")), { ic: "sliders", on: filterCount > 0, n: filterCount > 0 ? filterCount : null });
  return `<div class="toolbar">
    ${seg([{ value: "all", label: esc(t(lang, "board.all")) }, { value: "mine", label: esc(t(lang, "board.mine")) }], scope)}
    <span class="sep"></span>
    <div class="chips">${qchips}</div>
    <div class="spacer"></div>
    ${filterChip}
    ${right}
    ${showLive ? (liveHtml || liveMeta(lang)) : ""}
  </div>`;
}

/* ---------------- Board ---------------- */
export function boardColumns({ user, lang = "en", list = tasks, emptyText = "Nothing here yet.", showAdd = true, addLabels = null }) {
  return `<div class="board">${statusOrder
    .map((st, i) => {
      const col = list.filter((x) => x.status === st);
      const body = col.length
        ? col.map((task) => taskCard(task, { lang, memberView: user })).join("")
        : `<div class="bcol-empty">${emptyText}</div>`;
      return `<section class="bcol">
        <div class="bcol-head">
          <span class="bcol-idx">0${i + 1}</span>
          <span class="bcol-title"><span class="sdot ${st === "in_progress" ? "progress" : st}"></span>${esc(statusLabel(st, lang))}</span>
          <span class="bcol-count">${col.length}</span>
          ${showAdd && addLabels ? `<span class="bcol-add">${ibtn("plus", { s: "sm", title: addLabels[st] || "Add task" })}</span>` : ""}
        </div>
        <div class="bcol-body">${body}</div>
      </section>`;
    })
    .join("")}</div>`;
}

export function boardHead({ lang = "en", actions = "", kicker = null, title = null, kickerLive = true }) {
  return pageHead({
    kicker: `${kickerLive ? '<span class="live-dot"></span>' : ""}${esc(kicker || t(lang, "board.kicker"))}`,
    title: title || t(lang, "board.title"),
    actions
  });
}

export function headActions(lang = "en", { newTask = true, search = true } = {}) {
  return `${search ? `<div class="search" style="width:248px">${icon("search", 16, 2)}<span class="txt">${esc(t(lang, "action.search"))}</span><span class="kbd">⌘K</span></div>` : ""}
    ${newTask ? btn(esc(t(lang, "action.newTask")), { v: "primary", ic: "plus" }) : ""}`;
}

/* ---------------- List view ---------------- */
export function listRows({ user = "raka", lang = "en", list = tasks }) {
  const prioRank = { high: 0, medium: 1, low: 2 };
  const sorted = [...list].sort((a, b) => {
    if (a.due && b.due && a.due !== b.due) return a.due < b.due ? -1 : 1;
    if (a.due && !b.due) return -1;
    if (!a.due && b.due) return 1;
    if (a.priority !== b.priority) return prioRank[a.priority] - prioRank[b.priority];
    return a.id < b.id ? 1 : -1;
  });
  const rows = sorted
    .map((task) => {
      const creator = members[task.createdBy];
      return `<div class="trow item list-grid">
        <div style="min-width:0">
          <div class="t-title">${esc(task.title)}</div>
          <div class="t-sub">${task.id}${dotSep}${lang === "id" ? "Dibuat oleh" : "Created by"} ${esc(creator.name)}</div>
        </div>
        <div>${badgeStatus(task.status, lang)}</div>
        <div>${badgePriority(task.priority, lang)}</div>
        <div class="t-person${task.assignee ? "" : " unassigned"}">${avatar(task.assignee, "xs")}<span class="truncate">${task.assignee ? esc(members[task.assignee].name) : esc(t(lang, "card.unassigned"))}</span></div>
        <div>${dueChip(task, lang) || `<span class="c3 sm">—</span>`}</div>
        <div>${ibtn("more-horizontal", { s: "sm", title: "Task actions" })}</div>
      </div>`;
    })
    .join("");
  return `<div class="table">
    <div class="trow head list-grid"><div>${esc(t(lang, "list.tasks"))}</div><div>${esc(t(lang, "list.status"))}</div><div>${esc(t(lang, "list.priority"))}</div><div>${esc(t(lang, "list.assignee"))}</div><div>${esc(t(lang, "list.due"))}</div><div></div></div>
    ${rows}
  </div>
  <div class="table-foot">
    <span class="kicker">${esc(t(lang, "list.showing"))}</span>
    <div class="pager">
      <span class="meta"><span class="live-dot"></span>${esc(t(lang, "time.justNow"))}</span>
      ${btn(esc(t(lang, "list.loadMore")), { v: "secondary", s: "sm" })}
    </div>
  </div>`;
}

export function listHead({ lang = "en", actions = "" }) {
  return pageHead({ kicker: esc(t(lang, "list.kicker")), title: esc(t(lang, "list.title")), actions });
}

/* ---------------- Activity log ---------------- */
export function activityLog(id, { limit = 5 } = {}) {
  return `<div class="log">${activityFor(id)
    .slice(0, limit)
    .map((a) => `<div class="log-item"><span class="log-ic ${a.tone || ""}">${icon(a.ic, 13, 2)}</span><div><div class="log-txt">${a.html}</div><div class="log-when">${esc(a.when)}</div></div></div>`)
    .join("")}</div>`;
}

/* ---------------- Task drawer ---------------- */
export function taskDrawer({ task, viewer, lang = "en", mode = null, logLimit = 5 }) {
  const m = members[viewer];
  const editable = canEditTask(viewer, task);
  const deletable = canDeleteTask(viewer, task);
  const assignable = canChangeAssignee(viewer, task);
  const info = dueInfo(task, lang);
  const assignee = task.assignee ? members[task.assignee] : null;
  const totalActivity = activityFor(task.id).length;
  const olderLink = logLimit < totalActivity ? `<div class="sm-m" style="margin-top:10px;display:inline-flex;align-items:center;gap:5px;color:var(--ink-600)">${icon("chevron-down", 14, 2)} Show ${totalActivity - logLimit} older ${totalActivity - logLimit === 1 ? "entry" : "entries"}</div>` : "";

  const head = `<div class="drawer-head">
    <span class="kicker" style="color:var(--ink-500)">Task · ${task.id}</span>
    ${badgeStatus(task.status, lang)}
    <span class="spacer"></span>
    ${ibtn("link", { s: "sm", title: "Copy task link" })}
    ${ibtn("x", { title: "Close" })}
  </div>`;

  let body = "";
  let foot = "";

  if (editable) {
    const statusSelect = `<div class="select"><span class="val">${badgeStatus(task.status, lang)}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div>`;
    const prioritySelect = `<div class="select"><span class="val">${badgePriority(task.priority, lang)}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div>`;
    const assigneeField = assignable
      ? `<div class="field"><div class="label">Assignee</div><div class="select"><span class="val">${assignee ? `${avatar(assignee, "xs")}<span>${esc(assignee.name)}</span>` : `${avatar(null, "xs")}<span style="color:var(--ink-500)">${esc(t(lang, "card.unassigned"))}</span>`}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div></div>`
      : `<div class="field"><div class="label">Assignee</div><div class="d-assignee-lock">${avatar(assignee, "xs")}<span>${esc(assignee ? assignee.name : "Unassigned")}</span><span class="lock">${icon("lock", 14, 2)}</span></div><div class="helper">Only the owner or creator can change the assignee.</div></div>`;
    const dueValue = task.due ? `<span class="val">${esc(info.date)}</span>${info.kind === "today" ? `<span class="badge today">Today</span>` : info.kind === "overdue" ? `<span class="badge overdue">${esc(info.label)}</span>` : ""}` : `<span class="val" style="color:var(--ink-400)">No due date</span>`;
    body = `
      <div class="d-title-input">${esc(task.title)}</div>
      <div class="meta-grid">
        <div class="field"><div class="label">Status</div>${statusSelect}</div>
        <div class="field"><div class="label">Priority</div>${prioritySelect}</div>
        ${assigneeField}
        <div class="field"><div class="label">Due date</div><div class="input"><span class="lead">${icon("calendar", 16, 1.9)}</span>${dueValue}<span class="trail">${icon("chevron-down", 15, 2)}</span></div></div>
      </div>
      <div class="field"><div class="label"><span>Description</span><span class="opt">Optional</span></div><div class="textarea d-desc-edit">${esc(task.desc)}</div></div>
      <div>
        <div class="sec-head"><span class="sec-title">Activity <span class="kicker">· ${totalActivity} entries</span></span><span class="mono-xs c3">Newest first</span></div>
        ${activityLog(task.id, { limit: logLimit })}
        ${olderLink}
      </div>`;

    if (deletable) {
      foot = `<div class="drawer-foot">
        ${btn("Move to Trash", { v: "danger-soft", ic: "trash" })}
        <div class="actions">${btn("Discard", { v: "ghost" })}${btn("Save changes", { v: "primary" })}</div>
      </div>`;
    } else {
      foot = `<div class="drawer-foot">
        <div class="foot-meta">${icon("user", 14, 1.9)}Created by <b>${esc(members[task.createdBy].name)}</b></div>
        <div class="actions">${btn("Discard", { v: "ghost" })}${btn("Save changes", { v: "primary" })}</div>
      </div>`;
    }
  } else {
    const facts = `<div class="facts"><div class="fgrid">
      <div class="fact"><div class="fk">Status</div><div class="fv">${badgeStatus(task.status, lang)}</div></div>
      <div class="fact"><div class="fk">Priority</div><div class="fv">${badgePriority(task.priority, lang)}</div></div>
      <div class="fact"><div class="fk">Assignee</div><div class="fv">${assignee ? `${avatar(assignee, "xs")}<span>${esc(assignee.name)}</span>` : `${avatar(null, "xs")}<span class="c3" style="font-weight:400">${esc(t(lang, "card.unassigned"))}</span>`}</div></div>
      <div class="fact"><div class="fk">Due date</div><div class="fv">${task.due ? `${icon("calendar", 15, 1.9)}<span>${esc(info.date)}</span>` : `<span class="c3" style="font-weight:400">No due date</span>`}${info.kind === "today" ? `<span class="badge today">Today</span>` : info.kind === "overdue" ? `<span class="badge overdue">${esc(info.label)}</span>` : ""}</div></div>
    </div></div>`;
    body = `
      <h2 class="d-title-ro">${esc(task.title)}</h2>
      ${facts}
      <div><div class="sec-head"><span class="sec-title">Description</span></div><p class="body" style="margin:0;color:var(--ink-600)">${esc(task.desc)}</p></div>
      <div>
        <div class="sec-head"><span class="sec-title">Activity <span class="kicker">· ${totalActivity} entries</span></span><span class="mono-xs c3">Newest first</span></div>
        ${activityLog(task.id, { limit: logLimit })}
        ${olderLink}
      </div>`;
    foot = `<div class="drawer-foot" style="display:block">
      <div class="ro-note">${icon("eye", 16, 1.9)}<span><b style="color:var(--ink-900)">Read-only for you.</b> Only the owner, the task's creator, or its assignee can change it. Everyone in Studio North can follow its activity.</span></div>
    </div>`;
  }

  return `<div class="drawer">${head}<div class="drawer-body">${body}</div>${foot}</div>`;
}

/* ---------------- Desktop frame wrapper ---------------- */
export function desktopFrame({ id = "", w = 1440, h = 900, user = "raka", lang = "en", active = "board", head = "", toolbar = "", content = "", overlay = "", cls = "", frameCls = "", rail = false, bare = false, title = "", wsMeta = null, myCount = null }) {
  const inner = bare
    ? content
    : `<div class="shell${rail ? " rail-shell" : ""}">${sidebar({ user, lang, active, rail, wsMeta, myCount })}<div class="main${cls ? " " + cls : ""}">${head}${toolbar}<div class="content">${content}</div></div></div>`;
  return `<div class="frame${frameCls ? " " + frameCls : ""}" data-screen="${id}" data-title="${esc(title)}" style="width:${w}px;height:${h}px">${inner}${overlay}</div>`;
}

/* ---------------- Mobile chrome ---------------- */
export function mTop({ user = "raka", lang = "en", right = "", left = null }) {
  const m = members[user];
  return `<div class="m-top">
    ${left || `<div class="ws"><span class="logo sm"><span class="mark">T</span></span><span class="nm">Studio North</span></div>`}
    <div class="right">${right || `${ibtn("search", { s: "sm", title: "Search" })}${avatar(m, "sm")}`}</div>
  </div>`;
}

export function bottomNav({ user = "raka", lang = "en", active = "board" }) {
  const owner = members[user].role === "owner";
  const items = [
    { key: "board", ic: "columns", label: t(lang, "nav.board") },
    { key: "my", ic: "check-circle", label: t(lang, "nav.my") },
    { key: "members", ic: "users", label: t(lang, "nav.members") },
    owner ? { key: "trash", ic: "trash", label: t(lang, "nav.trash") } : { key: "settings", ic: "sliders", label: t(lang, "nav.settings") }
  ];
  return `<nav class="bnav">${items
    .map((it) => `<a class="bnav-item${it.key === active ? " on" : ""}" href="#${it.key}"><span class="ic">${icon(it.ic, 19, 1.9)}</span><span>${esc(it.label)}</span></a>`)
    .join("")}</nav>`;
}

export function mDetailTop({ title = "", right = "", backIcon = "chevron-left" } = {}) {
  return `<div class="m-detail-top">${ibtn(backIcon, { title: "Back" })}<div class="mid">${title}</div>${right}</div>`;
}

/* Generic centered state content (used desktop + mobile) */
export function stateCenter({ tone = "accent", iconName = "inbox", kicker, title, body, actions = "", meta = "" }) {
  return `<div class="state-center"><div class="state-card">
    <div class="ic tile ${tone} lg" style="width:64px;height:64px;border-radius:18px">${icon(iconName, 28, 1.7)}</div>
    <div class="kicker st-kicker">${kicker}</div>
    <h2 class="st-title">${title}</h2>
    <p class="st-body">${body}</p>
    ${actions ? `<div class="st-actions">${actions}</div>` : ""}
    ${meta ? `<div class="st-meta">${meta}</div>` : ""}
  </div></div>`;
}
