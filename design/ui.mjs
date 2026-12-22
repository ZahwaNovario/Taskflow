// Taskflow design kit — small HTML building blocks (icons, logo, avatars, badges, buttons).
import { members, statusMeta, priorityMeta, dueInfo, t } from "./data.mjs";

export const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ICONS = {
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.2-4.2"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>',
  "chevron-up": '<path d="m18 15-6-6-6 6"/>',
  "chevron-right": '<path d="m9 18 6-6-6-6"/>',
  "chevron-left": '<path d="m15 18-6-6 6-6"/>',
  "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  "arrow-left": '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  "arrow-up": '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  "arrow-down": '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  "arrow-up-right": '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  "rotate-ccw": '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  sliders: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
  columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M15 4v16"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>',
  "alert-triangle": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  "alert-circle": '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  "more-horizontal": '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  "more-vertical": '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  "log-out": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  grip: '<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  smartphone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  tablet: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M12 18h.01"/>',
  "panel-left": '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  "corner-down-left": '<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>',
  "arrow-up-down": '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>'
};

export function icon(name, size = 18, sw = 1.75, cls = "") {
  const body = ICONS[name] || ICONS.dot;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ""} aria-hidden="true">${body}</svg>`;
}

export function logo(size = "", { href = "#", cls = "" } = {}) {
  return `<a class="logo ${size}${cls ? " " + cls : ""}" href="${href}"><span class="mark">T</span><span class="word">Taskflow</span></a>`;
}

export function avatar(memberKey, size = "") {
  if (!memberKey) {
    const sz = size === "xs" ? 11 : size === "sm" ? 12 : size === "lg" ? 16 : 13;
    return `<span class="avatar av-un ${size}">${icon("user", sz, 2)}</span>`;
  }
  const m = typeof memberKey === "string" ? members[memberKey] : memberKey;
  return `<span class="avatar ${m.av} ${size}" title="${esc(m.name)}">${m.initials}</span>`;
}

export function badgeStatus(status, lang = "en", cls = "") {
  const tone = status === "in_progress" ? "progress" : status;
  return `<span class="badge ${tone}${cls ? " " + cls : ""}"><span class="dot"></span>${esc(statusMeta[status].label[lang])}</span>`;
}
export function badgePriority(priority, lang = "en", cls = "") {
  return `<span class="badge prio ${priority}${cls ? " " + cls : ""}"><span class="bars"><i></i><i></i><i></i></span>${esc(priorityMeta[priority].label[lang])}</span>`;
}
export function dueChip(task, lang = "en") {
  const info = dueInfo(task, lang);
  if (!info) return "";
  if (info.kind === "overdue") return `<span class="badge overdue">${esc(info.label)}</span>`;
  if (info.kind === "today") return `<span class="badge today">${esc(info.label)}</span>`;
  return `<span class="due">${icon("calendar", 13, 2)}${esc(info.label)}</span>`;
}

export function btn(label, { v = "primary", s = "", ic = "", icR = "", cls = "", style = "", disabled = false, block = false, loading = false } = {}) {
  const isz = s === "sm" ? 15 : s === "lg" ? 18 : 17;
  return `<button type="button" class="btn ${v}${s ? " " + s : ""}${block ? " block" : ""}${loading ? " loading" : ""}${cls ? " " + cls : ""}"${disabled ? " disabled" : ""}${style ? ` style="${style}"` : ""}>${loading ? '<span class="spinner"></span>' : ic ? icon(ic, isz, 2) : ""}<span>${label}</span>${icR ? icon(icR, isz, 2) : ""}</button>`;
}
export function ibtn(ic, { s = "", v = "", size = 18, cls = "", style = "", title = "" } = {}) {
  return `<button type="button" class="ibtn${s ? " " + s : ""}${v ? " " + v : ""}${cls ? " " + cls : ""}"${style ? ` style="${style}"` : ""}${title ? ` title="${esc(title)}" aria-label="${esc(title)}"` : ""}>${icon(ic, size, 1.9)}</button>`;
}

export function seg(items, active, { dark = false, sm = false, cls = "" } = {}) {
  return `<div class="seg${dark ? " dark" : ""}${sm ? " sm" : ""}${cls ? " " + cls : ""}">${items
    .map((it) => {
      const value = typeof it === "string" ? it : it.value;
      const label = typeof it === "string" ? it : it.label;
      return `<span class="opt${value === active ? " on" : ""}">${label}</span>`;
    })
    .join("")}</div>`;
}

export function langSwitch(lang, { dark = false } = {}) {
  if (dark) return seg([{ value: "en", label: "EN" }, { value: "id", label: "ID" }], lang, { dark: true });
  return `<span class="lang-pill"><span class="opt${lang === "en" ? " on" : ""}">${icon("globe", 13, 1.9)}EN</span><span class="opt${lang === "id" ? " on" : ""}">ID</span></span>`;
}

export function chip(label, { n = null, on = false, ic = "", x = false, cls = "", sm = false } = {}) {
  return `<span class="chip${on ? " on" : ""}${sm ? " sm" : ""}${cls ? " " + cls : ""}">${ic ? icon(ic, sm ? 13 : 14, 2) : ""}<span>${label}</span>${n !== null ? `<span class="n">${n}</span>` : ""}${x ? icon("x", 12, 2) : ""}</span>`;
}

export function pill(text, tone = "", ic = "") {
  return `<span class="pill-note${tone ? " " + tone : ""}">${ic ? icon(ic, 12, 2) : ""}${text}</span>`;
}

export const dotSep = '<span class="dot-sep"></span>';

export function taskCard(task, { lang = "en", showDesc = false, compact = false, selected = false, memberView = null, style = "", idAttr = "" } = {}) {
  const info = dueInfo(task, lang);
  const stateCls = info?.kind === "overdue" ? " overdue" : info?.kind === "today" && task.status !== "done" ? " today" : "";
  const done = task.status === "done";
  const assigneeName = task.assignee ? members[task.assignee].name : t(lang, "card.unassigned");
  const first = task.assignee ? members[task.assignee].name.split(" ")[0] : "";
  const dueHtml = dueChip(task, lang);
  return `<article class="card${compact ? " compact" : ""}${stateCls}${done ? " done" : ""}${selected ? " selected" : ""}"${idAttr ? ` data-task="${task.id}"` : ""}${style ? ` style="${style}"` : ""}>
    <div class="card-top">
      <span class="lead">${badgePriority(task.priority, lang)}${done ? `<span class="checkdone">${icon("check", 11, 2.6)}</span>` : ""}</span>
      ${dueHtml}
    </div>
    <div class="card-title">${esc(task.title)}</div>
    ${showDesc ? `<div class="card-desc">${esc(task.desc)}</div>` : ""}
    <div class="card-foot">
      <span class="card-person${task.assignee ? "" : " unassigned"}">${avatar(task.assignee, "xs")}<span class="nm">${memberView && task.assignee === memberView ? (lang === "id" ? "Anda" : "You") : esc(assigneeName)}</span></span>
      <span class="card-id">${task.id}</span>
    </div>
  </article>`;
}
