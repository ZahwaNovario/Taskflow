// Taskflow — interactive Stage 1 prototype (vanilla ES modules, no build step).
// Reuses the design kit's tokens, components and sample content: ../data.mjs, ../ui.mjs.
// Every screen mirrors a frame in the Figma file and every permission rule mirrors docs/permissions.md.

import {
  t, members, tasks, pendingInvite, trashItems, TODAY, statusOrder, dueInfo, fmtDate,
  canEditTask, canDeleteTask, canChangeAssignee
} from "../data.mjs";
import { esc, icon, logo, avatar, badgeStatus, badgePriority, dueChip, taskCard, dotSep } from "../ui.mjs";
import { pt, pcopy } from "./copy.mjs";

/* ==========================================================================
   1. Constants & tiny helpers
   ========================================================================== */
const BASE_KEYS = ["raka", "maya", "dimas", "sari", "theo"];
const ORIGINAL_TASKS = tasks.map((x) => ({ ...x }));
const ORIGINAL_TRASH = trashItems.map((x) => ({ ...x }));
const BASE_INFO = Object.fromEntries(BASE_KEYS.map((k) => [k, { ...members[k] }]));
const INVITE_DATE = { en: "Fri, 25 Dec 2026", id: "Jum, 25 Des 2026" };
const LANG_KEY = "taskflow.lang";

const EN_WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ID_WD = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const EN_MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ID_MO = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const EN_MO_L = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ID_MO_L = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const EN_WD_L = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ID_WD_L = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const app = document.getElementById("app");
const dockEl = document.getElementById("dock");
const toastEl = document.getElementById("toast");

let S = null;
let toastTimer = null;

function savedLang() {
  try { return localStorage.getItem(LANG_KEY) === "id" ? "id" : "en"; } catch { return "en"; }
}
function saveLang(lang) { try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ } }

const L = (key, vars) => pt(S.lang, key, vars);
const T = (key) => t(S.lang, key);
const $ = (sel, root = document) => root.querySelector(sel);

function toUTC(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); }
function addDays(iso, n) { const dt = toUTC(iso); dt.setUTCDate(dt.getUTCDate() + n); return dt.toISOString().slice(0, 10); }
function fmtLong(iso, lang = S.lang, withYear = true) {
  if (!iso) return "";
  const dt = toUTC(iso);
  const base = `${(lang === "id" ? ID_WD : EN_WD)[dt.getUTCDay()]}, ${dt.getUTCDate()} ${(lang === "id" ? ID_MO : EN_MO)[dt.getUTCMonth()]}`;
  return withYear ? `${base} ${dt.getUTCFullYear()}` : base;
}
function longDate() {
  const dt = toUTC(TODAY);
  return S.lang === "id" ? `${ID_WD_L[dt.getUTCDay()]}, ${dt.getUTCDate()} ${ID_MO_L[dt.getUTCMonth()]}` : `${EN_WD_L[dt.getUTCDay()]}, ${dt.getUTCDate()} ${EN_MO_L[dt.getUTCMonth()]}`;
}
function initialsOf(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
}
function bpNow() { const w = window.innerWidth; return w < 768 ? "mobile" : w < 1280 ? "tablet" : "desktop"; }
function defaultFilters() { return { scope: "all", quick: null, priority: null, assignee: null, search: "" }; }

/* ==========================================================================
   2. Activity seed (structured so every entry renders in EN and ID)
   ========================================================================== */
const w = (k) => ({ en: pcopy.en[`log.when.${k}`], id: pcopy.id[`log.when.${k}`] });
const NOW = { en: "Just now", id: "Baru saja" };

function seedActivity() {
  return {
    "T-014": [
      { ic: "calendar", tone: "", kind: "dueFrom", who: "dimas", whoName: BASE_INFO.dimas.name, data: { from: "2026-12-21", to: "2026-12-22" }, when: w("yesterday") },
      { ic: "columns", tone: "blue", kind: "moved", who: "dimas", whoName: BASE_INFO.dimas.name, data: { from: "todo", to: "in_progress" }, when: w("yesterday2") },
      { ic: "flag", tone: "", kind: "priority", who: "raka", whoName: BASE_INFO.raka.name, data: { p: "high" }, when: w("dec20_0915") },
      { ic: "user", tone: "accent", kind: "assigned", who: "raka", whoName: BASE_INFO.raka.name, data: { to: "dimas" }, when: w("dec20_0914") },
      { ic: "plus", tone: "green", kind: "created", who: "raka", whoName: BASE_INFO.raka.name, when: w("dec20_0912") }
    ],
    "T-013": [
      { ic: "flag", tone: "", kind: "priority", who: "raka", whoName: BASE_INFO.raka.name, data: { p: "high" }, when: w("dec20_1120") },
      { ic: "plus", tone: "green", kind: "created", who: "raka", whoName: BASE_INFO.raka.name, when: w("dec20_1118") }
    ],
    "T-015": [
      { ic: "columns", tone: "blue", kind: "moved", who: "maya", whoName: BASE_INFO.maya.name, data: { from: "todo", to: "in_progress" }, when: w("today0805") },
      { ic: "plus", tone: "green", kind: "created", who: "maya", whoName: BASE_INFO.maya.name, when: w("yday1520") }
    ]
  };
}

/* ==========================================================================
   3. State
   ========================================================================== */
function freshState() {
  tasks.splice(0, tasks.length, ...ORIGINAL_TASKS.map((x) => ({ ...x })));
  Object.keys(members).forEach((k) => { delete members[k]; });
  BASE_KEYS.forEach((k) => { members[k] = { ...BASE_INFO[k] }; });
  return {
    tasks,
    lang: savedLang(),
    bp: bpNow(),
    user: null,
    persona: "raka",
    pendingJoin: false,
    inviteFlow: false,
    pendingAuth: null,
    inviteEmail: pendingInvite.email,
    ws: "Studio North",
    memberKeys: [...BASE_KEYS],
    removedNames: {},
    invites: [{ email: pendingInvite.email, invitedBy: pendingInvite.invitedBy, sent: { en: "2 days ago", id: "2 hari lalu" }, expires: { ...INVITE_DATE } }],
    trash: ORIGINAL_TRASH.map((x) => ({ ...x, snapshot: null, activity: null })),
    activity: seedActivity(),
    taskSeq: 19,
    base: "board",
    filters: defaultFilters(),
    form: null,
    draft: null,
    dialog: null,
    menu: null,
    sheet: null,
    sheetKey: null,
    mSearch: false,
    logLimit: {},
    dockOpen: false,
  };
}

const isOwner = () => !!S.user && members[S.user]?.role === "owner";
const memberName = (key) => (key ? members[key]?.name || S.removedNames[key] || key : "");
const ownerName = () => memberName(S.memberKeys.find((k) => members[k]?.role === "owner"));
const currentInvite = () => S.invites.find((i) => i.email === S.inviteEmail) || null;

/* ==========================================================================
   4. Router
   ========================================================================== */
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [name, id] = raw.split("/");
  return { name: name || "", id: id ? decodeURIComponent(id) : null };
}
function go(name, id = null) {
  const h = "#/" + name + (id ? "/" + encodeURIComponent(id) : "");
  if (location.hash === h) onRoute(); else location.hash = h;
}
function navigate(h) {
  if (location.hash === h) onRoute(); else location.hash = h;
}

function onRoute() {
  const { name, id } = parseHash();
  const authed = !!S.user && !!members[S.user];
  const authPages = ["sign-in", "sign-up", "check-email", "onboarding"];

  if (!name) { location.replace("#/" + (authed ? "board" : "sign-in")); return; }
  if (!authed && !authPages.includes(name) && name !== "invite") { location.replace("#/sign-in"); return; }
  if (authed && authPages.includes(name)) {
    if (S.pendingJoin) { location.replace("#/invite"); return; }
    location.replace("#/board"); return;
  }
  if (S.pendingJoin && name !== "invite") { location.replace("#/invite"); return; }
  if (name === "check-email" && !S.pendingAuth) { location.replace("#/sign-in"); return; }
  if (name === "onboarding" && !S.pendingAuth) { location.replace("#/sign-in"); return; }

  let route = { name, id };
  if (name === "task") {
    if (!S.tasks.some((x) => x.id === id)) { location.replace("#/" + (S.base || "board")); return; }
    if (!S.draft || S.draft.id !== id) openDraft(id);
    if (S.route?.name !== "task") S.base = S.base || "board";
  } else {
    S.draft = null;
    S.dialog = null;
    S.menu = null;
    S.sheet = null;
    S.sheetKey = null;
    if (name === "list") { S.base = "list"; S.filters.scope = "all"; }
    else if (name === "my") { S.base = "board"; S.filters.scope = "mine"; }
    else if (name === "board") { S.base = "board"; S.filters.scope = "all"; }
  }
  if (name === "trash" && authed && !isOwner()) route = { name: "trash-denied", id: null };

  const known = ["sign-in", "sign-up", "check-email", "onboarding", "invite", "board", "list", "my", "members", "trash", "trash-denied", "settings", "task"];
  if (!known.includes(route.name)) route = { name: authed ? "board" : "sign-in", id: null };
  S.route = route;
  S.base = route.name === "list" ? "list" : route.name === "my" ? "board" : (route.name === "task" ? S.base : (["board", "list"].includes(route.name) ? S.base : S.base));
  render();
}

function activeNav() {
  const n = S.route?.name;
  if (n === "task") return S.base === "list" ? "list" : "board";
  if (n === "my") return "my";
  return n || "board";
}
function openDraft(id) {
  if (S.draft && S.draft.id === id) return;
  const task = S.tasks.find((x) => x.id === id);
  if (!task) { S.draft = null; return; }
  S.draft = { id, title: task.title, desc: task.desc, status: task.status, priority: task.priority, assignee: task.assignee || "", due: task.due || "", error: null };
}

/* ==========================================================================
   5. Building blocks
   ========================================================================== */
function act(name, data = {}) {
  return `data-act="${name}"` + Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
}
function pbtn(label, { v = "primary", s = "", ic = "", icR = "", cls = "", block = false, disabled = false, action = "", data = {}, title = "" } = {}) {
  const isz = s === "sm" ? 15 : s === "lg" ? 18 : 17;
  return `<button type="button" class="btn ${v}${s ? " " + s : ""}${block ? " block" : ""}${cls ? " " + cls : ""}"${disabled ? " disabled" : ""}${action ? " " + act(action, data) : ""}${title ? ` title="${esc(title)}"` : ""}>${ic ? icon(ic, isz, 2) : ""}<span>${label}</span>${icR ? icon(icR, isz, 2) : ""}</button>`;
}
function pibtn(ic, { s = "", cls = "", title = "", action = "", data = {} } = {}) {
  return `<button type="button" class="ibtn${s ? " " + s : ""}${cls ? " " + cls : ""}"${title ? ` title="${esc(title)}" aria-label="${esc(title)}"` : ""}${action ? " " + act(action, data) : ""}>${icon(ic, s === "sm" ? 16 : 18, 1.9)}</button>`;
}
function pchip(labelHtml, { n = null, on = false, ic = "", cls = "", action = "", data = {}, title = "" } = {}) {
  return `<button type="button" class="chip${on ? " on" : ""}${cls ? " " + cls : ""}"${action ? " " + act(action, data) : ""}${title ? ` title="${esc(title)}"` : ""}>${ic ? icon(ic, 14, 2) : ""}<span>${labelHtml}</span>${n !== null ? `<span class="n">${n}</span>` : ""}</button>`;
}
function pillHtml(text, tone = "", ic = "") {
  return `<span class="pill-note${tone ? " " + tone : ""}">${ic ? icon(ic, 12, 2) : ""}${text}</span>`;
}
function langSeg(dark = false) {
  return `<div class="seg${dark ? " dark" : ""}" role="group" aria-label="${esc(T("lang.label"))}"><button type="button" class="opt${S.lang === "en" ? " on" : ""}" data-act="set-lang" data-lang="en">EN</button><button type="button" class="opt${S.lang === "id" ? " on" : ""}" data-act="set-lang" data-lang="id">ID</button></div>`;
}
function langPill() {
  return `<span class="lang-pill"><button type="button" class="opt${S.lang === "en" ? " on" : ""}" data-act="set-lang" data-lang="en">${icon("globe", 13, 1.9)}EN</button><button type="button" class="opt${S.lang === "id" ? " on" : ""}" data-act="set-lang" data-lang="id">ID</button></span>`;
}
function segButtons(items, active, actionName, dataKey = "v") {
  return `<div class="seg" role="group">${items.map((it) => `<button type="button" class="opt${it.v === active ? " on" : ""}" data-act="${actionName}" data-${dataKey}="${esc(it.v)}">${esc(it.l)}</button>`).join("")}</div>`;
}
function logSegButtons(items, active, actionName) {
  return `<div class="seg" role="group">${items.map((it) => `<button type="button" class="opt${it.v === active ? " on" : ""}" data-act="${actionName}" data-v="${esc(it.v)}">${it.l}</button>`).join("")}</div>`;
}

function fieldHtml({ label, bind, value = "", ph = "", lead = "", type = "text", trail = "", helper = "", helperCls = "", right = "", enter = "", autofocus = false, disabled = false, state = "", ariaLabel = "" }) {
  return `<div class="field"><div class="label"><span>${label}</span>${right || ""}</div>
    <div class="input${state ? " " + state : ""}${disabled ? " disabled" : ""}">${lead ? `<span class="lead">${icon(lead, 16, 1.9)}</span>` : ""}<input class="pin" type="${type}" data-bind="${bind}" value="${esc(value)}" placeholder="${esc(ph)}"${enter ? ` data-enter="${enter}"` : ""}${autofocus ? " data-autofocus" : ""}${disabled ? " disabled" : ""}${ariaLabel ? ` aria-label="${esc(ariaLabel)}"` : ""} autocomplete="off" spellcheck="false" autocapitalize="off">${trail ? `<span class="trail">${trail}</span>` : ""}</div>
    ${helper ? `<div class="helper ${helperCls}">${helper}</div>` : ""}</div>`;
}

function pselect(bind, options, value, { lg = false, autofocus = false, ariaLabel = "" } = {}) {
  return `<span class="select-wrap${lg ? " lg" : ""}"><select data-bind="${bind}"${autofocus ? " data-autofocus" : ""}${ariaLabel ? ` aria-label="${esc(ariaLabel)}"` : ""}>${options.map((o) => `<option value="${esc(o.v)}"${String(o.v) === String(value) ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select><span class="chev">${icon("chevron-down", 15, 2)}</span></span>`;
}
const statusOptions = () => statusOrder.map((s) => ({ v: s, l: T("status." + s) }));
const priorityOptions = () => ["low", "medium", "high"].map((p) => ({ v: p, l: T("priority." + p) }));
const assigneeOptions = (withUnassigned = true) => [
  ...(withUnassigned ? [{ v: "", l: L("t.unassigned") }] : []),
  ...S.memberKeys.map((k) => ({ v: k, l: members[k].name }))
];

function pageHeadHtml({ kicker = "", title = "", sub = "", actions = "" }) {
  return `<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1 class="page-title">${title}</h1>${sub ? `<p class="page-sub">${sub}</p>` : ""}</div><div class="page-actions">${actions}</div></div>`;
}
function emptyStateCard({ tone = "accent", ic = "inbox", kicker = "", title = "", body = "", actions = "" }) {
  return `<div class="state-center"><div class="state-card">
    <div class="ic tile ${tone} lg" style="width:64px;height:64px;border-radius:18px">${icon(ic, 28, 1.7)}</div>
    <div class="kicker st-kicker">${esc(kicker)}</div>
    <h2 class="st-title">${esc(title)}</h2>
    <p class="st-body">${esc(body)}</p>
    ${actions ? `<div class="st-actions">${actions}</div>` : ""}
  </div></div>`;
}

/* ==========================================================================
   6. Toasts
   ========================================================================== */
function toast(msg, tone = "ok") {
  if (!toastEl) return;
  toastEl.className = "toast show" + (tone === "info" ? " info" : "");
  toastEl.innerHTML = `${icon(tone === "info" ? "info" : "check-circle", 16, 2.1)}<span>${esc(msg)}</span>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3800);
}

/* ==========================================================================
   7. Auth & onboarding views
   ========================================================================== */
function wsFoot() {
  return S.lang === "id" ? `${S.ws} · ${S.memberKeys.length} anggota` : `${S.ws} · ${S.memberKeys.length} members`;
}
function brandPanel() {
  const spec = tasks.find((x) => x.id === "T-014") || tasks[0];
  return `<div class="auth-brand">
    <div class="grid-lines"></div>
    <div class="on-dark" style="position:relative">${logo("", { href: "#/sign-in" })}</div>
    <div class="stamp">${L("brand.stamp")}</div>
    <div class="hero">
      <div class="kicker" style="color:var(--persimmon-400)">${esc(L("brand.kicker"))}</div>
      <h1 class="display t-hero" style="color:var(--paper-50);margin-top:18px;max-width:480px">${esc(L("brand.heroA"))}<em class="italic" style="color:var(--persimmon-400)">${esc(L("brand.heroEm"))}</em></h1>
      <p class="lede">${esc(L("brand.lede"))}</p>
    </div>
    ${spec ? `<div class="specimen"><div class="tag">${esc(L("brand.tag"))}</div>${taskCard(spec, { lang: S.lang })}</div>` : ""}
    <div class="foot"><span>${esc(wsFoot())}</span><span>${esc(L("brand.footB"))}</span></div>
  </div>`;
}

function signInCard() {
  if (!S.form || S.form.for !== "sign-in") {
    const inv = currentInvite();
    S.form = { for: "sign-in", email: S.inviteFlow && inv ? inv.email : "", password: "" };
  }
  const f = S.form;
  return `<div class="card-kicker"><span class="kicker" style="color:var(--persimmon-700)">${esc(L("auth.signIn.kicker"))}</span></div>
  <h2 class="display t-d3 title">${esc(L("auth.signIn.title"))}</h2>
  <p class="body sub" style="margin-bottom:0">${esc(L("auth.signIn.sub"))}</p>
  <div class="form">
    ${fieldHtml({ label: esc(L("auth.email")), bind: "form.email", value: f.email || "", ph: L("auth.emailPh"), lead: "mail", type: "email", enter: "sign-in", autofocus: true, ariaLabel: L("auth.email") })}
    ${fieldHtml({ label: esc(L("auth.password")), bind: "form.password", value: f.password || "", ph: L("auth.passwordPh"), lead: "lock", type: "password", enter: "sign-in", trail: icon("eye", 16, 1.9), right: `<span class="sm-m" style="color:var(--persimmon-700);font-weight:600">${esc(L("auth.forgot"))}</span>`, ariaLabel: L("auth.password") })}
    <div class="row-between"><span class="check on"><span class="box">${icon("check", 12, 2.8)}</span>${esc(L("auth.remember"))}</span></div>
    ${pbtn(esc(L("auth.signIn")), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "sign-in" })}
    <div class="auth-note">${icon("shield", 15, 1.9)}<span>${esc(L("auth.private"))}</span></div>
  </div>
  <div class="auth-alt">${esc(L("auth.newHere"))} <b class="link" role="button" tabindex="0" data-act="to-signup">${esc(L("auth.createAccount"))}</b></div>`;
}

function signUpCard() {
  if (!S.form || S.form.for !== "sign-up") {
    const inv = currentInvite();
    S.form = { for: "sign-up", name: "", email: S.inviteFlow && inv ? inv.email : "", password: "", error: null };
  }
  const f = S.form;
  const pwErr = f.error === "password";
  return `<div class="card-kicker"><span class="kicker" style="color:var(--persimmon-700)">${esc(L("auth.signUp.kicker"))}</span></div>
  <h2 class="display t-d3 title">${esc(L("auth.signUp.title"))}</h2>
  <p class="body sub" style="margin-bottom:0">${esc(L("auth.signUp.sub"))}</p>
  <div class="form">
    ${fieldHtml({ label: esc(L("auth.fullName")), bind: "form.name", value: f.name || "", ph: L("auth.fullNamePh"), lead: "user", enter: "sign-up", autofocus: true, ariaLabel: L("auth.fullName") })}
    ${fieldHtml({ label: esc(L("auth.workEmail")), bind: "form.email", value: f.email || "", ph: L("auth.emailPh"), lead: "mail", type: "email", enter: "sign-up", ariaLabel: L("auth.workEmail") })}
    ${fieldHtml({ label: esc(L("auth.password")), bind: "form.password", value: f.password || "", ph: L("auth.passwordCreatePh"), lead: "lock", type: "password", enter: "sign-up", state: pwErr ? "error" : "", helper: pwErr ? esc(L("auth.passwordErr")) : esc(L("auth.passwordHelp")), helperCls: pwErr ? "error" : "", ariaLabel: L("auth.password") })}
    ${pbtn(esc(L("auth.createAccountBtn")), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "sign-up" })}
    <div class="auth-note">${icon("mail", 15, 1.9)}<span>${esc(L("auth.verifyNote"))}</span></div>
  </div>
  <div class="auth-alt">${esc(L("auth.haveAccount"))} <b class="link" role="button" tabindex="0" data-act="to-signin">${esc(L("auth.signIn"))}</b></div>`;
}

function centerFrame(card, foot = "") {
  return `<div class="frame proto-root authv center-auth"><div class="center-page">
    <div class="corner-logo">${logo("", { href: "#/sign-in" })}</div>
    <div class="corner-right">${langPill()}</div>
    ${card}
    ${foot ? `<div class="foot-note">${esc(foot)}</div>` : ""}
  </div></div>`;
}

function checkEmailCard() {
  const pa = S.pendingAuth || { email: "you@studio.co" };
  return `<div class="auth-card" style="width:480px;text-align:left">
    <div class="tile accent lg" style="width:56px;height:56px;border-radius:16px;display:grid;place-items:center">${icon("mail", 26, 1.8)}</div>
    <div class="kicker" style="margin-top:20px;color:var(--persimmon-700)">${esc(L("checkEmail.kicker"))}</div>
    <h2 class="display t-d3" style="margin-top:8px">${esc(L("checkEmail.title"))}</h2>
    <p class="body" style="margin:10px 0 0">${esc(L("checkEmail.body", { email: pa.email }))}</p>
    <div style="margin-top:22px;display:flex;flex-direction:column;gap:10px">
      ${pbtn(esc(L("checkEmail.verified")), { v: "primary", s: "lg", block: true, ic: "check-circle", action: "verified-email" })}
      ${pbtn(esc(L("checkEmail.resend")), { v: "secondary", s: "lg", block: true, ic: "refresh", action: "resend-email" })}
      ${pbtn(esc(L("checkEmail.other")), { v: "ghost", s: "lg", block: true, action: "other-email" })}
    </div>
    <div class="auth-note" style="margin-top:18px">${icon("info", 15, 1.9)}<span>${esc(L("checkEmail.note"))}</span></div>
    <div class="kicker" style="margin-top:14px;font-size:9.5px;letter-spacing:.09em;color:var(--ink-400)">${esc(L("checkEmail.demo"))}</div>
  </div>`;
}

function onboardingCard() {
  if (!S.form || S.form.for !== "onboarding") S.form = { for: "onboarding", ws: "", error: null };
  const f = S.form;
  const pa = S.pendingAuth || { name: "Raka Wijaya", email: "raka@studionorth.co" };
  const err = f.error === "ws";
  return `<div class="auth-card" style="width:520px">
    <div class="stepper-row">
      <div class="auth-steps">
        <span class="st"><span class="n">${icon("check", 11, 2.6)}</span>${esc(L("onb.step1"))}</span>
        <span class="ln"></span>
        <span class="st on"><span class="n">2</span>${esc(L("onb.step2"))}</span>
      </div>
      <span class="kicker">${esc(L("onb.of"))}</span>
    </div>
    <div class="spec-rule"></div>
    <div class="kicker" style="color:var(--persimmon-700)">${esc(L("onb.kicker"))}</div>
    <h2 class="display t-d3" style="margin-top:8px">${esc(L("onb.title"))}</h2>
    <p class="body" style="margin:10px 0 0">${esc(L("onb.sub"))}</p>
    <div class="form">
      <div class="field">
        <div class="label"><span>${esc(L("onb.label"))}</span></div>
        <div class="input${err ? " error" : ""}"><input class="pin" data-bind="form.ws" value="${esc(f.ws || "")}" placeholder="Studio North" maxlength="80" data-enter="onb" data-autofocus aria-label="${esc(L("onb.label"))}" autocomplete="off"></div>
        ${err ? `<div class="helper error">${esc(L("onb.err"))}</div>` : `<div class="helper">${esc(L("onb.helper"))}</div>`}
      </div>
      <div class="invite-people">${avatar("raka", "sm")}<span class="who"><b>${esc(pa.name)}</b> · ${esc(L("onb.ownerNote"))}</span><span class="spacer"></span><span class="kicker" style="font-size:10px">${esc(pa.email)}</span></div>
      ${pbtn(esc(L("onb.create")), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "create-workspace" })}
      <div class="auth-note">${icon("users", 15, 1.9)}<span>${esc(L("onb.next"))}</span></div>
    </div>
  </div>`;
}

function inviteCard() {
  const inv = currentInvite();
  const authed = !!S.user && !!members[S.user];
  if (!inv) {
    return `<div class="auth-card" style="width:480px;text-align:left">
      <div class="tile danger lg" style="width:56px;height:56px;border-radius:16px;display:grid;place-items:center">${icon("alert-triangle", 26, 1.8)}</div>
      <div class="kicker" style="margin-top:20px;color:var(--persimmon-700)">${esc(L("invite.kicker"))}</div>
      <h2 class="display t-d3" style="margin-top:8px">${esc(L("invite.gone.title"))}</h2>
      <p class="body" style="margin:10px 0 0">${esc(L("invite.gone.body"))}</p>
      <div style="margin-top:22px;display:flex;flex-direction:column;gap:10px">${pbtn(esc(L("invite.gone.back")), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "back-signin" })}</div>
    </div>`;
  }
  const inviter = memberName(inv.invitedBy);
  if (authed && S.pendingJoin) {
    const email = members[S.user].email;
    return `<div class="auth-card" style="width:500px">
      <div class="invite-crest">${esc(S.ws.slice(0, 1).toUpperCase())}</div>
      <div class="kicker" style="margin-top:18px;color:var(--persimmon-700)">${esc(L("invite.kicker"))}</div>
      <h2 class="display t-d3" style="margin-top:8px">${esc(L("invite.preauthedTitle", { ws: S.ws }))}</h2>
      <p class="body" style="margin:10px 0 0">${esc(L("invite.preauthedBody", { email, ws: S.ws }))}</p>
      <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px">
        ${pbtn(esc(L("invite.join", { ws: S.ws })), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "join-invite" })}
        ${pbtn(esc(L("invite.decline")), { v: "ghost", s: "lg", block: true, action: "decline-invite" })}
      </div>
      <div class="auth-note" style="margin-top:16px">${icon("info", 15, 1.9)}<span>${esc(L("invite.note"))}</span></div>
    </div>`;
  }
  if (authed) {
    const u = members[S.user];
    return `<div class="auth-card" style="width:500px">
      <div class="tile accent lg" style="width:56px;height:56px;border-radius:16px;display:grid;place-items:center">${icon("mail", 26, 1.8)}</div>
      <div class="kicker" style="margin-top:20px;color:var(--persimmon-700)">${esc(L("invite.kicker"))}</div>
      <h2 class="display t-d3" style="margin-top:8px">${esc(L("invite.wrongEmail.title"))}</h2>
      <p class="body" style="margin:10px 0 0">${esc(L("invite.wrongEmail.body", { user: u.email, email: inv.email }))}</p>
      <div style="margin-top:22px;display:flex;flex-direction:column;gap:10px">${pbtn(esc(L("invite.wrongEmail.btn")), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "switch-account" })}</div>
    </div>`;
  }
  const first = S.memberKeys.slice(0, 3);
  const people = first.map((k) => avatar(k, "sm")).join("");
  return `<div class="auth-card" style="width:500px">
    <div class="invite-crest">${esc(S.ws.slice(0, 1).toUpperCase())}</div>
    <div class="kicker" style="margin-top:18px;color:var(--persimmon-700)">${esc(L("invite.kicker"))}</div>
    <h2 class="display t-d3" style="margin-top:8px">${esc(L("invite.title", { ws: S.ws }))}</h2>
    <p class="body" style="margin:10px 0 0">${esc(L("invite.body", { inviter, email: inv.email, ws: S.ws }))}</p>
    <div class="invite-people" style="margin-top:18px"><span class="flex items-center">${people}</span><span class="who">${esc(L("invite.people", { names: first.map((k) => members[k].name.split(" ")[0]).join(", "), n: Math.max(S.memberKeys.length - 3, 0) }))}</span></div>
    <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px">
      ${pbtn(esc(L("invite.signInAccept")), { v: "primary", s: "lg", block: true, icR: "arrow-right", action: "invite-signin" })}
      ${pbtn(esc(L("invite.createAccept")), { v: "secondary", s: "lg", block: true, action: "invite-signup" })}
    </div>
    <div class="auth-note" style="margin-top:16px">${icon("info", 15, 1.9)}<span>${esc(L("invite.note"))}</span></div>
  </div>`;
}

function viewAuth() {
  const name = S.route.name;
  if (name === "sign-in" || name === "sign-up") {
    const card = name === "sign-in" ? signInCard() : signUpCard();
    return `<div class="frame proto-root authv"><div class="auth-wrap">${S.bp === "desktop" ? brandPanel() : ""}<div class="auth-main"><div class="auth-top">${langPill()}</div><div class="auth-card">${card}</div></div></div></div>`;
  }
  if (name === "check-email") return centerFrame(checkEmailCard(), L("checkEmail.foot"));
  if (name === "onboarding") return centerFrame(onboardingCard(), L("onb.foot"));
  if (name === "invite") {
    const inv = currentInvite();
    return centerFrame(inviteCard(), inv ? L("invite.foot", { email: inv.email, date: inv.expires[S.lang] }) : "");
  }
  return "";
}

/* ==========================================================================
   8. Desktop / tablet shell
   ========================================================================== */
function wsMetaLine() {
  const m = S.memberKeys.length, c = S.tasks.length;
  return S.lang === "id" ? `${m} anggota · ${c} tugas` : `${m} ${m === 1 ? "member" : "members"} · ${c} ${c === 1 ? "task" : "tasks"}`;
}

function sidebarHtml(active) {
  const m = members[S.user];
  const owner = m.role === "owner";
  const rail = S.bp === "tablet";
  const myCount = S.tasks.filter((x) => x.createdBy === S.user || x.assignee === S.user).length;
  const item = (key, ic, label, { on = false, count = null } = {}) =>
    `<a class="sb-item${on ? " on" : ""}" href="#/${key}" data-nav="${key}" title="${esc(label)}">${icon(ic, 18, 1.8)}<span class="txt">${esc(label)}</span>${count !== null ? `<span class="count">${count}</span>` : ""}</a>`;
  const nav = `<div class="sb-group"><div class="sb-label">${esc(T("nav.workspace"))}</div>
      ${item("board", "columns", T("nav.board"), { on: active === "board" })}
      ${item("list", "list", T("nav.list"), { on: active === "list" })}
      ${item("my", "check-circle", T("nav.my"), { on: active === "my", count: myCount })}
    </div>
    <div class="sb-group"><div class="sb-label">${esc(T(owner ? "nav.manage" : "nav.team"))}</div>
      ${item("members", "users", T("nav.members"), { on: active === "members" })}
      ${owner ? item("trash", "trash", T("nav.trash"), { on: active === "trash" || active === "trash-denied", count: S.trash.length }) : ""}
      ${item("settings", "sliders", T("nav.settings"), { on: active === "settings" })}
    </div>`;

  if (rail) {
    return `<aside class="sb rail">
      <div class="sb-top">${logo("", { href: "#/board" })}</div>
      ${nav}
      <div class="sb-divider"></div>
      <div class="sb-foot">
        ${pibtn("globe", { cls: "dark", title: S.lang === "id" ? "English" : "Bahasa Indonesia", action: "toggle-lang" })}
        <div class="sb-user">${avatar(m, "sm")}<div class="meta"><div class="nm">${esc(m.name)}</div></div>${pibtn("log-out", { cls: "dark sm", title: T("nav.signout"), action: "sign-out" })}</div>
      </div>
    </aside>`;
  }
  return `<aside class="sb">
    <div class="sb-top">${logo("", { href: "#/board" })}</div>
    <div class="sb-ws"><div class="kicker">${esc(T("nav.workspace"))}</div><div class="name truncate">${esc(S.ws)}</div><div class="meta">${esc(wsMetaLine())}</div></div>
    ${nav}
    <div class="sb-foot">
      <div class="sb-lang"><span class="kicker">${esc(T("lang.label"))}</span>${langSeg(true)}</div>
      <div class="sb-user">${avatar(m, "sm")}<div style="min-width:0"><div class="nm truncate">${esc(m.name)}</div><div class="rl">${esc(T("role." + m.role))}</div></div><span class="out">${pibtn("log-out", { cls: "dark sm", title: T("nav.signout"), action: "sign-out" })}</span></div>
    </div>
  </aside>`;
}

function filteredTasks() {
  const f = S.filters;
  const user = S.user;
  let list = S.tasks.slice();
  if (f.scope === "mine") list = list.filter((x) => x.createdBy === user || x.assignee === user);
  if (f.quick === "assigned") list = list.filter((x) => x.assignee === user);
  if (f.quick === "created") list = list.filter((x) => x.createdBy === user);
  if (f.quick === "overdue") list = list.filter((x) => x.status !== "done" && x.due && x.due < TODAY);
  if (f.quick === "today") list = list.filter((x) => x.status !== "done" && x.due === TODAY);
  if (f.priority) list = list.filter((x) => x.priority === f.priority);
  if (f.assignee) list = list.filter((x) => (f.assignee === "none" ? !x.assignee : x.assignee === f.assignee));
  if (f.search.trim()) {
    const q = f.search.trim().toLowerCase();
    list = list.filter((x) => `${x.title} ${x.desc} ${x.id}`.toLowerCase().includes(q));
  }
  return list;
}
function ranking(list) {
  const prio = { high: 0, medium: 1, low: 2 };
  return [...list].sort((a, b) => {
    if (a.due && b.due && a.due !== b.due) return a.due < b.due ? -1 : 1;
    if (a.due && !b.due) return -1;
    if (!a.due && b.due) return 1;
    if (a.priority !== b.priority) return prio[a.priority] - prio[b.priority];
    return a.id < b.id ? 1 : -1;
  });
}
function quickCounts() {
  const u = S.user;
  return {
    assigned: S.tasks.filter((x) => x.assignee === u).length,
    created: S.tasks.filter((x) => x.createdBy === u).length,
    overdue: S.tasks.filter((x) => x.status !== "done" && x.due && x.due < TODAY).length,
    today: S.tasks.filter((x) => x.status !== "done" && x.due === TODAY).length
  };
}
const filterCount = () => (S.filters.priority ? 1 : 0) + (S.filters.assignee ? 1 : 0);

function taskCardHtml(task) {
  return taskCard(task, { lang: S.lang, memberView: S.user, idAttr: "1" })
    .replace("<article ", `<article tabindex="0" role="button" aria-label="${esc(task.title)}" `);
}

function toolbarHtml() {
  const c = quickCounts();
  const f = S.filters;
  const fc = filterCount();
  return `<div class="toolbar">
    ${segButtons([{ v: "all", l: T("board.all") }, { v: "mine", l: T("board.mine") }], f.scope, "set-scope")}
    <span class="sep"></span>
    <div class="chips">
      ${pchip(esc(T("qf.assigned")), { n: c.assigned, on: f.quick === "assigned", cls: "q-assigned", action: "toggle-quick", data: { q: "assigned" } })}
      ${pchip(esc(T("qf.created")), { n: c.created, on: f.quick === "created", cls: "q-created", action: "toggle-quick", data: { q: "created" } })}
      ${pchip(esc(T("qf.overdue")), { n: c.overdue, on: f.quick === "overdue", cls: "q-overdue", action: "toggle-quick", data: { q: "overdue" } })}
      ${pchip(esc(T("qf.today")), { n: c.today, on: f.quick === "today", cls: "q-today", action: "toggle-quick", data: { q: "today" } })}
    </div>
    <div class="spacer"></div>
    ${pchip(esc(L("filter.button")), { n: fc || null, ic: "sliders", on: fc > 0, action: "open-filters", title: L("filter.button") })}
    <span class="meta"><span class="live-dot"></span>${esc(T("live"))}</span>
  </div>`;
}

function boardHtml(list) {
  return `<div class="board">${statusOrder.map((st, i) => {
    const col = list.filter((x) => x.status === st);
    const body = col.length ? col.map(taskCardHtml).join("") : `<div class="bcol-empty">${esc(L("board.emptyFilter"))}</div>`;
    return `<section class="bcol">
      <div class="bcol-head">
        <span class="bcol-idx">0${i + 1}</span>
        <span class="bcol-title"><span class="sdot ${st === "in_progress" ? "progress" : st}"></span>${esc(T("col." + st))}</span>
        <span class="bcol-count">${col.length}</span>
        <span class="bcol-add">${pibtn("plus", { s: "sm", title: L("board.addTo", { col: T("col." + st) }), action: "new-task", data: { status: st } })}</span>
      </div>
      <div class="bcol-body">${body}</div>
    </section>`;
  }).join("")}</div>`;
}

function listTableHtml(list) {
  const rows = ranking(list).map((task) => `<div class="trow item list-grid" tabindex="0" role="button" data-task="${esc(task.id)}" aria-label="${esc(task.title)}">
    <div style="min-width:0"><div class="t-title">${esc(task.title)}</div><div class="t-sub">${esc(task.id)}${dotSep}${esc(L("t.createdBy"))} ${esc(memberName(task.createdBy))}</div></div>
    <div>${badgeStatus(task.status, S.lang)}</div>
    <div class="hide-tb">${badgePriority(task.priority, S.lang)}</div>
    <div class="t-person hide-tb${task.assignee ? "" : " unassigned"}">${avatar(task.assignee || null, "xs")}<span class="truncate">${esc(task.assignee ? memberName(task.assignee) : L("t.unassigned"))}</span></div>
    <div>${dueChip(task, S.lang) || `<span class="c3 sm">—</span>`}</div>
    <div>${pibtn("more-horizontal", { s: "sm", title: T("t.task") })}</div>
  </div>`).join("");
  return `<div class="table">
    <div class="trow head list-grid"><div>${esc(T("list.tasks"))}</div><div>${esc(T("list.status"))}</div><div class="hide-tb">${esc(T("list.priority"))}</div><div class="hide-tb">${esc(T("list.assignee"))}</div><div>${esc(T("list.due"))}</div><div></div></div>
    ${rows}
  </div>
  <div class="table-foot"><span class="kicker">${esc(L("list.showing", { n: list.length, total: S.tasks.length }))}</span><div class="pager"><span class="meta"><span class="live-dot"></span>${esc(T("time.justNow"))}</span></div></div>`;
}

function noMatchCard(kicker) {
  return emptyStateCard({ tone: "accent", ic: "search", kicker, title: L("state.noMatch.title"), body: L("state.noMatch.body"), actions: pbtn(esc(L("state.clearFilters")), { v: "secondary", ic: "rotate-ccw", action: "clear-filters" }) });
}
function resultsHtml(active, list = filteredTasks()) {
  if (S.tasks.length === 0) {
    return emptyStateCard({
      tone: "accent", ic: "inbox", kicker: L("board.freshKicker"), title: L("board.freshTitle"), body: L("board.freshBody"),
      actions: `${pbtn(esc(L("board.freshCta")), { v: "primary", ic: "plus", action: "new-task" })}${pbtn(esc(L("board.freshInvite")), { v: "secondary", ic: "users", action: "open-invite" })}`
    });
  }
  if (active === "list") {
    return list.length ? `<div style="padding:0 32px 22px">${listTableHtml(list)}</div>` : noMatchCard(T("list.title"));
  }
  return list.length ? boardHtml(list) : noMatchCard(T("board.title"));
}

function searchBoxHtml() {
  return `<div class="search" style="width:248px">${icon("search", 16, 2)}<input class="pin" data-bind="filters.search" value="${esc(S.filters.search)}" placeholder="${esc(T("action.search"))}" aria-label="${esc(T("action.search"))}" autocomplete="off" spellcheck="false"><span class="kbd">⌘K</span></div>`;
}
function headActionsHtml(newTask = true) {
  return `${searchBoxHtml()}${newTask ? pbtn(esc(T("action.newTask")), { v: "primary", ic: "plus", action: "new-task" }) : ""}`;
}

function boardPageBits(active) {
  const isList = active === "list";
  const head = pageHeadHtml({
    kicker: isList ? esc(L("list.kicker", { ws: S.ws })) : `<span class="live-dot"></span>${esc(L("board.kicker", { ws: S.ws, date: longDate() }))}`,
    title: esc(isList ? T("list.title") : T("board.title")),
    actions: headActionsHtml()
  });
  return { head, toolbar: toolbarHtml(), results: resultsHtml(active) };
}

/* ---------- Members page ---------- */
function roleCardsHtml() {
  const card = (tone, ic, title, keys) => `<div class="role-card"><div class="rt"><span class="tile ${tone}" style="width:28px;height:28px;border-radius:8px">${icon(ic, 15, 2)}</span>${esc(title)}</div><ul>${keys.map((k) => `<li>${esc(L(k))}</li>`).join("")}</ul></div>`;
  return `<div class="role-cards">${card("accent", "key", T("role.owner"), ["role.owner1", "role.owner2", "role.owner3", "role.owner4"])}${card("", "users", T("role.member"), ["role.member1", "role.member2", "role.member3", "role.member4"])}</div>`;
}

function membersPageBits() {
  const owner = isOwner();
  const n = S.memberKeys.length;
  const head = pageHeadHtml({
    kicker: esc(L("mem.kicker", { ws: S.ws })),
    title: esc(T("members.title")),
    sub: esc(owner ? L("mem.sub", { n, ws: S.ws }) : L("mem.subMember", { n })),
    actions: owner ? pbtn(esc(L("mem.invite")), { v: "primary", ic: "plus", action: "open-invite" }) : pillHtml(esc(L("mem.viewOnly")), "", "eye")
  });
  const rows = S.memberKeys.map((k) => {
    const m = members[k];
    const isO = m.role === "owner";
    const you = k === S.user ? ` <span class="pill-note accent" style="height:20px;padding:0 7px;font-size:10.5px">${esc(L("mem.you"))}</span>` : "";
    const action = isO
      ? pibtn("lock", { s: "sm", cls: "disabled", title: L("mem.ownerLocked") })
      : pibtn("more-horizontal", { s: "sm", title: L("mem.rowActions"), action: "member-menu", data: { key: k } });
    return `<div class="mem-row mem-grid${owner ? "" : " readonly"}">
      <div class="mem-person">${avatar(m, "lg")}<div style="min-width:0"><div class="nm truncate">${esc(m.name)}${you}</div></div></div>
      <div>${isO ? `<span class="badge accent">${icon("key", 11, 2.2)}${esc(T("role.owner"))}</span>` : `<span class="badge neutral">${esc(T("role.member"))}</span>`}</div>
      ${owner ? `<div class="mem-mail mem-col-email">${esc(m.email)}</div><div style="display:flex;justify-content:flex-end">${action}</div>` : ""}
    </div>`;
  }).join("");
  const pending = S.invites.length
    ? S.invites.map((inv) => `<div class="invite-card">
        <span class="tile amber">${icon("mail", 19, 1.8)}</span>
        <div style="flex:1;min-width:0"><div class="ui-m" style="font-weight:600;color:var(--ink-900)">${esc(inv.email)}</div><div class="inv-meta">${esc(L("mem.invitedMeta", { name: memberName(inv.invitedBy), when: inv.sent[S.lang], date: inv.expires[S.lang] }))}</div></div>
        ${pbtn(esc(L("mem.resend")), { v: "secondary", s: "sm", ic: "refresh", action: "resend-invite", data: { email: inv.email } })}
        ${pbtn(esc(L("mem.revoke")), { v: "ghost", s: "sm", action: "revoke-invite", data: { email: inv.email } })}
      </div>`).join("<div style=\"height:8px\"></div>")
    : `<div class="pending-empty">${esc(L("mem.noPending"))}</div>`;
  const content = `<div style="padding:0 32px 28px">
    ${!owner ? `<div class="ro-note" style="max-width:720px;margin-bottom:16px">${icon("eye", 16, 1.9)}<span>${L("mem.viewNote")}</span></div>` : ""}
    <div class="mem-sec-head" style="margin-top:0"><div class="flex items-center gap-2"><span class="sec-title">${esc(T("members.title"))}</span><span class="kicker">${esc(owner ? L("mem.peopleOwner", { n }) : L("mem.people", { n }))}</span></div>${owner ? `<span class="kicker hide-tb">${esc(L("mem.ownerCol"))}</span>` : ""}</div>
    <div class="mem-list">
      <div class="mem-row head mem-grid${owner ? "" : " readonly"}"><div>${esc(T("members.colMember"))}</div><div>${esc(T("members.colRole"))}</div>${owner ? `<div class="mem-col-email">${esc(T("members.colEmail"))}</div><div></div>` : ""}</div>
      ${rows}
    </div>
    ${owner ? `<div class="mem-sec-head"><div class="flex items-center gap-2"><span class="sec-title">${esc(L("mem.pending"))}</span><span class="kicker">· ${S.invites.length}</span></div><span class="kicker hide-tb">${esc(L("mem.expires"))}</span></div>${pending}` : ""}
    <div class="mem-sec-head"><div class="flex items-center gap-2"><span class="sec-title">${esc(L("mem.rolesTitle"))}</span></div>${owner ? `<span class="kicker hide-tb">${esc(L("mem.rolesSrc"))}</span>` : ""}</div>
    ${roleCardsHtml()}
  </div>`;
  return { head, toolbar: "", results: content };
}

/* ---------- Trash & denied ---------- */
function deniedBits() {
  const head = pageHeadHtml({ kicker: esc(L("denied.kicker")), title: esc(T("nav.trash")), actions: pillHtml(esc(L("trash.ownerPill")), "accent", "lock") });
  const results = emptyStateCard({
    tone: "danger", ic: "lock", kicker: L("denied.kicker"), title: L("denied.title"), body: L("denied.body"),
    actions: pbtn(esc(L("denied.btn")), { v: "primary", ic: "columns", action: "go", data: { to: "board" } })
  });
  return { head, toolbar: "", results };
}
function trashPageBits(denied) {
  if (denied) return deniedBits();
  const head = pageHeadHtml({ kicker: esc(L("trash.kicker", { ws: S.ws })), title: esc(T("trash.title")), sub: esc(T("trash.sub")), actions: pillHtml(esc(L("trash.ownerPill")), "accent", "lock") });
  let results;
  if (!S.trash.length) {
    results = emptyStateCard({ tone: "", ic: "trash", kicker: L("trash.emptyKicker"), title: L("trash.emptyTitle"), body: L("trash.emptyBody") });
  } else {
    const rows = S.trash.map((it) => `<div class="trash-row">
      <span class="tile danger">${icon("trash", 19, 1.8)}</span>
      <div style="min-width:0;flex:1"><div class="tt">${esc(it.title)}</div><div class="tm">${esc(T("trash.deletedBy"))} <b>${esc(memberName(it.deletedBy))}</b>${dotSep}${esc(it.when[S.lang])}<span class="mono-s" style="color:var(--ink-500);margin-left:6px">${esc(it.id)}</span></div></div>
      <div class="trash-actions">${pbtn(esc(T("trash.restore")), { v: "secondary", ic: "rotate-ccw", action: "restore", data: { id: it.id } })}${pbtn(esc(T("trash.delete")), { v: "danger-soft", ic: "trash", action: "ask-delete", data: { id: it.id } })}</div>
    </div>`).join("");
    results = `<div style="padding:0 32px 24px">
      <div class="trash-list"><div class="trow head" style="grid-template-columns:minmax(0,1fr) auto;display:grid"><div>${esc(L("trash.colTask"))}${dotSep}${S.trash.length}</div><div>${esc(L("trash.colActions"))}</div></div>${rows}</div>
      <div class="ro-note" style="margin-top:14px;max-width:680px">${icon("shield", 16, 1.9)}<span><b style="color:var(--ink-900)">${esc(L("trash.noteBold"))}</b> ${esc(L("trash.note"))}</span></div>
    </div>`;
  }
  return { head, toolbar: "", results };
}

/* ---------- Settings ---------- */
function settingsForm() {
  const key = "settings:" + S.user;
  if (!S.form || S.form.for !== key) S.form = { for: key, wsName: S.ws, displayName: members[S.user].name, errWs: false, errName: false };
  return S.form;
}
function settingsPageBits() {
  const owner = isOwner();
  const m = members[S.user];
  const f = settingsForm();
  const head = pageHeadHtml({
    kicker: esc(owner ? L("set.kicker", { ws: S.ws }) : L("set.kickerMember", { ws: S.ws })),
    title: esc(owner ? L("set.title") : L("m.account")),
    sub: esc(owner ? L("set.sub") : L("set.subMember"))
  });
  const wsCard = `<section class="set-card">
    <div class="set-head"><span class="tile accent">${icon("folder", 19, 1.8)}</span><div><div class="ht">${esc(L("set.ws"))}</div><div class="hs">${esc(L("set.wsDesc"))}</div></div></div>
    <div class="set-row">
      <div class="field" style="flex:1"><div class="label"><span>${esc(L("set.wsLabel"))}</span><span class="opt">${esc(L("set.wsChip"))}</span></div>
        <div class="input${f.errWs ? " error" : ""}"><input class="pin" data-bind="form.wsName" value="${esc(f.wsName ?? S.ws)}" maxlength="80" data-enter="save-ws" aria-label="${esc(L("set.wsLabel"))}" autocomplete="off"></div>
        ${f.errWs ? `<div class="helper error">${esc(L("set.errName"))}</div>` : ""}
      </div>
      ${pbtn(esc(L("set.saveName")), { v: "primary", action: "save-ws" })}
    </div>
    <div class="helper" style="margin-top:8px">${esc(L("set.ownerOnly"))}</div>
  </section>`;
  const profileCard = `<section class="set-card">
    <div class="set-head"><span class="tile blue">${icon("user", 19, 1.8)}</span><div><div class="ht">${esc(L("set.profile"))}</div><div class="hs">${esc(L("set.profileDesc"))}</div></div></div>
    <div class="meta-grid">
      <div class="field"><div class="label">${esc(L("set.displayName"))}</div><div class="input${f.errName ? " error" : ""}"><input class="pin" data-bind="form.displayName" value="${esc(f.displayName ?? m.name)}" maxlength="80" data-enter="save-profile" aria-label="${esc(L("set.displayName"))}" autocomplete="off"></div>${f.errName ? `<div class="helper error">${esc(L("set.errDisplay"))}</div>` : ""}</div>
      <div class="field"><div class="label">${esc(L("set.email"))}</div><div class="input disabled"><span class="val">${esc(m.email)}</span><span class="trail">${icon("lock", 14, 2)}</span></div></div>
    </div>
    <div class="flex items-center gap-3" style="margin-top:12px"><span class="helper">${esc(L("set.emailNote"))}</span><span class="spacer"></span>${pbtn(esc(L("set.saveProfile")), { v: owner ? "secondary" : "primary", action: "save-profile" })}</div>
  </section>`;
  const langCard = `<section class="set-card">
    <div class="set-head"><span class="tile green">${icon("globe", 19, 1.8)}</span><div><div class="ht">${esc(L("set.lang"))}</div><div class="hs">${esc(owner ? L("set.langDesc") : L("set.langDescMember"))}</div></div></div>
    <div class="flex items-center gap-3" style="flex-wrap:wrap">
      <div class="seg" role="group" aria-label="${esc(L("set.lang"))}">
        <button type="button" class="opt${S.lang === "en" ? " on" : ""}" data-act="set-lang" data-lang="en">${esc(L("set.langEn"))}</button>
        <button type="button" class="opt${S.lang === "id" ? " on" : ""}" data-act="set-lang" data-lang="id">${esc(L("set.langId"))}</button>
      </div>
      <span class="helper">${esc(L("set.langHelp"))}</span>
    </div>
    <div class="flex items-center gap-2" style="margin-top:12px;flex-wrap:wrap"><span class="kicker" style="font-size:10px">${esc(L("set.preview"))}</span>${badgeStatus("todo", S.lang)}${badgeStatus("in_progress", S.lang)}${badgeStatus("done", S.lang)}<span class="sm c3">· ${esc(fmtLong(TODAY))}</span></div>
  </section>`;
  const wsLocked = `<section class="set-card">
    <div class="set-head"><span class="tile">${icon("folder", 19, 1.8)}</span><div><div class="ht">${esc(L("set.ws"))}</div><div class="hs">${esc(L("set.wsMemberDesc"))}</div></div></div>
    <div class="d-assignee-lock" style="max-width:420px"><span style="color:var(--ink-500);font-weight:400">${esc(L("set.wsMemberLabel"))}</span><span style="color:var(--ink-400)">·</span><span>${esc(S.ws)}</span><span class="lock">${icon("lock", 14, 2)}</span></div>
    <div class="helper" style="margin-top:8px">${esc(L("set.renameHelp", { name: ownerName() }))}</div>
  </section>`;
  const aside = `<aside style="display:flex;flex-direction:column;gap:16px">
    <div class="set-side">
      <div class="kicker">${esc(L("set.yourRole"))}</div>
      <div class="display t-d4" style="color:var(--paper-50);margin-top:6px">${esc(T("role." + m.role))}</div>
      <p style="margin:8px 0 0;font-size:13px;line-height:20px;color:var(--ink-300)">${esc(owner ? L("set.roleOwnerDesc", { ws: S.ws }) : L("set.roleMemberDesc"))}</p>
      <div class="facts-dark">
        <div class="fd"><div class="k">${esc(L("set.ws"))}</div><div class="v">${esc(S.ws)}</div></div>
        <div class="fd"><div class="k">${esc(L("set.members"))}</div><div class="v">${esc(owner ? L("set.membersOwner", { n: S.memberKeys.length }) : L("set.membersMember", { n: S.memberKeys.length }))}</div></div>
        <div class="fd"><div class="k">${esc(L("set.signedIn"))}</div><div class="v">${esc(m.email)}</div></div>
      </div>
    </div>
    ${owner
      ? `<div class="side-card"><div class="flex items-center gap-2"><span class="tile" style="width:34px;height:34px;border-radius:10px">${icon("smartphone", 17, 1.9)}</span><div class="h3">${esc(L("set.installTitle"))}</div></div><p class="sm c2" style="margin:10px 0 12px">${esc(L("set.installBody"))}</p>${pbtn(esc(L("set.install")), { v: "secondary", s: "sm", ic: "arrow-down", action: "install" })}</div>`
      : `<div class="side-card"><div class="flex items-center gap-3">${avatar(S.memberKeys.find((k) => members[k].role === "owner"), "lg")}<div><div class="h3">${esc(ownerName())}</div><div class="kicker" style="font-size:10px;margin-top:2px">${esc(L("set.wsOwner"))}</div></div></div><p class="sm c2" style="margin:12px 0 0">${esc(L("set.ownerCardNote", { name: ownerName() }))}</p></div>`}
  </aside>`;
  const content = `<div class="settings-grid"><div class="set-stack">${owner ? wsCard : ""}${profileCard}${langCard}${owner ? "" : wsLocked}</div>${aside}</div>`;
  return { head, toolbar: "", results: content };
}

function buildPage(active) {
  switch (active) {
    case "board": case "my": return boardPageBits("board");
    case "list": return boardPageBits("list");
    case "members": return membersPageBits();
    case "trash": return trashPageBits(false);
    case "trash-denied": return trashPageBits(true);
    case "settings": return settingsPageBits();
    default: return boardPageBits("board");
  }
}
function pageHtml(active = activeNav()) {
  const p = buildPage(active);
  return `${p.head}${p.toolbar || ""}<div class="content"><div id="results">${p.results}</div></div>`;
}

/* ---------- Filters popover ---------- */
function filtersPopHtml() {
  const f = S.filters;
  const total = S.tasks.length;
  const n = filteredTasks().length;
  const c = quickCounts();
  const quick = [
    pchip(esc(T("qf.assigned")), { n: c.assigned, on: f.quick === "assigned", action: "toggle-quick", data: { q: "assigned" } }),
    pchip(esc(T("qf.created")), { n: c.created, on: f.quick === "created", action: "toggle-quick", data: { q: "created" } }),
    pchip(esc(T("qf.overdue")), { n: c.overdue, on: f.quick === "overdue", action: "toggle-quick", data: { q: "overdue" } }),
    pchip(esc(T("qf.today")), { n: c.today, on: f.quick === "today", action: "toggle-quick", data: { q: "today" } })
  ].join("");
  const prios = ["high", "medium", "low"].map((p) => pchip(badgePriority(p, S.lang), { on: f.priority === p, action: "toggle-priority", data: { p } })).join("");
  const people = [
    pchip(esc(L("filter.anyone")), { on: !f.assignee, action: "toggle-assignee", data: { k: "anyone" } }),
    pchip(esc(L("t.unassigned")), { on: f.assignee === "none", action: "toggle-assignee", data: { k: "none" } }),
    ...S.memberKeys.map((k) => pchip(`${avatar(k, "xs")}<span>${esc(members[k].name.split(" ")[0])}</span>`, { on: f.assignee === k, action: "toggle-assignee", data: { k } }))
  ].join("");
  const top = S.bp === "tablet" ? 118 : 128;
  const right = S.bp === "tablet" ? 24 : 32;
  return `<div class="soft-scrim" data-act="close-menu"></div>
  <div class="popover filt-pop" role="dialog" aria-label="${esc(L("filter.title"))}" style="top:${top}px;right:${right}px">
    <div class="fp-head"><h3 class="display t-d5" style="margin:0">${esc(L("filter.title"))}</h3><button type="button" class="fp-link" data-act="clear-filters">${esc(L("filter.clearAll"))}</button></div>
    <div class="fp-sec"><div class="fp-label">${esc(L("filter.quick"))}</div><div class="fp-row">${quick}</div></div>
    <div class="fp-sec"><div class="fp-label">${esc(L("filter.priority"))}</div><div class="fp-row">${prios}</div></div>
    <div class="fp-sec"><div class="fp-label">${esc(L("filter.assignee"))}</div><div class="fp-row">${people}</div></div>
    <div class="fp-foot"><span class="helper" style="font-weight:500;color:var(--ink-700)">${esc(L("filter.match", { n, total }))}</span>${pbtn(esc(L("filter.done")), { v: "primary", s: "sm", action: "close-menu" })}</div>
  </div>`;
}

/* ---------- Activity ---------- */
function logItemHtml(e) {
  const lang = S.lang;
  const who = esc(e.whoName || memberName(e.who));
  const d = e.data || {};
  let html = "";
  switch (e.kind) {
    case "created": html = L("log.created", { who }); break;
    case "priority": html = L("log.priority", { who, p: esc(T("priority." + d.p)) }); break;
    case "assigned": html = L("log.assigned", { who, to: esc(memberName(d.to)) }); break;
    case "unassigned": html = L("log.unassigned", { who }); break;
    case "moved": html = L("log.moved", { who, from: esc(T("status." + d.from)), to: esc(T("status." + d.to)) }); break;
    case "due": html = L("log.due", { who, d: esc(fmtDate(d.d, lang)) }); break;
    case "dueFrom": html = L("log.dueFrom", { who, from: esc(fmtDate(d.from, lang)), to: esc(fmtDate(d.to, lang)) }); break;
    case "renamed": html = L("log.renamed", { who }); break;
    case "described": html = L("log.described", { who }); break;
    case "trashed": html = L("log.trashed", { who }); break;
    case "restored": html = L("log.restored", { who }); break;
    case "autoUnassigned": html = L("log.autoUnassigned", { who }); break;
    default: html = "";
  }
  const when = e.when ? e.when[lang] || e.when.en : "";
  return `<div class="log-item"><span class="log-ic ${e.tone || ""}">${icon(e.ic, 13, 2)}</span><div><div class="log-txt">${html}</div><div class="log-when">${esc(when)}</div></div></div>`;
}
function activityBlock(taskId, { limit = 3 } = {}) {
  const all = S.activity[taskId] || [];
  const lim = Math.min(S.logLimit[taskId] ?? limit, all.length);
  const shown = all.slice(0, lim);
  const rest = all.length - lim;
  return `<div class="activity-block">
    <div class="sec-head"><span class="sec-title">${esc(L("t.activity"))} <span class="kicker">${esc(all.length === 1 ? L("t.entry") : L("t.entries", { n: all.length }))}</span></span><span class="mono-xs c3">${esc(L("t.newest"))}</span></div>
    <div class="log">${shown.map(logItemHtml).join("")}</div>
    ${rest > 0 ? `<button type="button" class="older-btn sm-m" data-act="show-older" data-id="${esc(taskId)}">${icon("chevron-down", 14, 2)} ${esc(rest === 1 ? L("t.olderOne") : L("t.older", { n: rest }))}</button>` : ""}
  </div>`;
}

/* ---------- Task body (shared by drawer, modal sheet & mobile full screen) ---------- */
function taskEditorBody(task, { assignable, mob = false }) {
  const d = S.draft;
  const err = d.error === "title";
  const statusField = `<div class="field"><div class="label">${esc(L("t.status"))}</div>${pselect("draft.status", statusOptions(), d.status, { lg: mob, ariaLabel: L("t.status") })}</div>`;
  const prioField = `<div class="field"><div class="label">${esc(L("t.priority"))}</div>${pselect("draft.priority", priorityOptions(), d.priority, { lg: mob, ariaLabel: L("t.priority") })}</div>`;
  const assigneeField = assignable
    ? `<div class="field"><div class="label">${esc(L("t.assignee"))}</div>${pselect("draft.assignee", assigneeOptions(true), d.assignee || "", { lg: mob, ariaLabel: L("t.assignee") })}</div>`
    : `<div class="field"><div class="label">${esc(L("t.assignee"))}</div><div class="d-assignee-lock"${mob ? ` style="height:46px;border-radius:12px;padding:0 9px 0 11px"` : ""}>${avatar(d.assignee || null, "xs")}<span>${esc(d.assignee ? memberName(d.assignee) : L("t.unassigned"))}</span><span class="lock">${icon("lock", 14, 2)}</span></div><div class="helper">${esc(L("t.lockAssignee"))}</div></div>`;
  const dueField = `<div class="field"><div class="label">${esc(L("t.due"))}</div><div class="input${mob ? " m-input-48" : ""}"><span class="lead">${icon("calendar", 16, 1.9)}</span><input class="pin" type="date" lang="${S.lang}" data-bind="draft.due" value="${esc(d.due || "")}" aria-label="${esc(L("t.due"))}"><span class="trail">${icon("chevron-down", 15, 2)}</span></div></div>`;
  return `<div class="field">
      <div class="d-title-input${err ? " error" : ""}"><textarea class="pin title-area" rows="1" data-bind="draft.title" maxlength="120" placeholder="${esc(L("t.titlePh"))}" aria-label="${esc(L("new.titleLabel"))}"${err ? " data-autofocus" : ""}>${esc(d.title)}</textarea></div>
      ${err ? `<div class="helper error">${esc(L("t.titleErr"))}</div>` : ""}
    </div>
    <div class="meta-grid" style="margin-top:${mob ? "0" : "0"}">${statusField}${prioField}${assigneeField}${dueField}</div>
    <div class="field"><div class="label"><span>${esc(L("t.description"))}</span><span class="opt">${esc(L("t.optional"))}</span></div><textarea class="textarea pin-area d-desc-edit" data-bind="draft.desc" rows="3" placeholder="${esc(L("t.descPh"))}" aria-label="${esc(L("t.description"))}">${esc(d.desc || "")}</textarea></div>
    ${activityBlock(task.id, { limit: mob ? 3 : 4 })}`;
}

function taskReadBody(task, { mob = false }) {
  const info = dueInfo(task, S.lang);
  const assignee = task.assignee ? members[task.assignee] : null;
  const facts = `<div class="facts"><div class="fgrid">
    <div class="fact"><div class="fk">${esc(L("t.status"))}</div><div class="fv">${badgeStatus(task.status, S.lang)}</div></div>
    <div class="fact"><div class="fk">${esc(L("t.priority"))}</div><div class="fv">${badgePriority(task.priority, S.lang)}</div></div>
    <div class="fact"><div class="fk">${esc(L("t.assignee"))}</div><div class="fv">${assignee ? `${avatar(assignee, "xs")}<span>${esc(assignee.name)}</span>` : `<span class="c3" style="font-weight:400">${esc(L("t.unassigned"))}</span>`}</div></div>
    <div class="fact"><div class="fk">${esc(L("t.due"))}</div><div class="fv">${task.due ? `${icon("calendar", 15, 1.9)}<span>${esc(fmtLong(task.due))}</span>${info.kind === "today" ? `<span class="badge today">${esc(T("card.dueToday"))}</span>` : info.kind === "overdue" ? `<span class="badge overdue">${esc(info.label)}</span>` : ""}` : `<span class="c3" style="font-weight:400">${esc(L("t.noDue"))}</span>`}</div></div>
  </div></div>`;
  return `<h2 class="d-title-ro"${mob ? ` style="font-size:24px;line-height:29px"` : ""}>${esc(task.title)}</h2>
    ${facts}
    <div><div class="sec-head"><span class="sec-title">${esc(L("t.description"))}</span></div><p class="body" style="margin:0;color:var(--ink-600)${mob ? ";font-size:14px;line-height:22px" : ""}">${task.desc ? esc(task.desc) : `<span style="color:var(--ink-400)">—</span>`}</p></div>
    ${activityBlock(task.id, { limit: mob ? 2 : 5 })}`;
}

function drawerHtml() {
  const task = S.tasks.find((x) => x.id === S.draft.id);
  if (!task) return "";
  const d = S.draft;
  const editable = canEditTask(S.user, task);
  const deletable = canDeleteTask(S.user, task);
  const assignable = canChangeAssignee(S.user, task);
  const head = `<div class="drawer-head"><span class="kicker" style="color:var(--ink-500)">${esc(L("t.task"))} · ${esc(task.id)}</span>${badgeStatus(d.status, S.lang)}<span class="spacer"></span>${pibtn("link", { s: "sm", title: L("t.copyLink"), action: "copy-link", data: { id: task.id } })}${pibtn("x", { title: L("t.close"), action: "close-task" })}</div>`;
  if (editable) {
    const foot = `<div class="drawer-foot">${deletable
      ? pbtn(esc(L("t.moveTrash")), { v: "danger-soft", ic: "trash", action: "ask-trash", data: { id: task.id } })
      : `<div class="foot-meta">${icon("user", 14, 1.9)}${esc(L("t.createdBy"))} <b>${esc(memberName(task.createdBy))}</b></div>`}<div class="actions">${pbtn(esc(L("t.discard")), { v: "ghost", action: "close-task" })}${pbtn(esc(L("t.save")), { v: "primary", action: "save-draft" })}</div></div>`;
    return `<div class="drawer" role="dialog" aria-modal="true" aria-label="${esc(task.title)}">${head}<div class="drawer-body">${taskEditorBody(task, { assignable })}</div>${foot}</div>`;
  }
  return `<div class="drawer" role="dialog" aria-modal="true" aria-label="${esc(task.title)}">${head}<div class="drawer-body">${taskReadBody(task, {})}</div><div class="drawer-foot" style="display:block"><div class="ro-note">${icon("eye", 16, 1.9)}<span><b style="color:var(--ink-900)">${esc(L("t.roTitle"))}</b> ${esc(L("t.roBody", { ws: S.ws }))}</span></div></div></div>`;
}

/* ---------- New task fields & invite fields ---------- */
function newTaskFields(withDesc) {
  const f = S.form;
  const mob = S.bp === "mobile";
  const err = f.error === "title";
  const big = mob ? " m-input-48" : "";
  const titleField = `<div class="field">
    <div class="label"><span>${esc(L("new.titleLabel"))}</span><span class="opt">${esc(L("new.titleHelp"))}</span></div>
    <div class="input${big}${err ? " error" : ""}"><input class="pin" data-bind="form.title" data-enter="task" data-autofocus value="${esc(f.title || "")}" maxlength="120" placeholder="${esc(L("t.titlePh"))}" aria-label="${esc(L("new.titleLabel"))}" aria-invalid="${err ? "true" : "false"}" autocomplete="off"></div>
    ${err ? `<div class="helper error">${esc(L("t.titleErr"))}</div>` : ""}
  </div>`;
  const descField = withDesc
    ? `<div class="field"><div class="label"><span>${esc(L("t.description"))}</span><span class="opt">${esc(L("t.optional"))}</span></div><textarea class="textarea pin-area" data-bind="form.desc" rows="3" style="min-height:84px" placeholder="${esc(L("new.descPh"))}" aria-label="${esc(L("t.description"))}">${esc(f.desc || "")}</textarea></div>`
    : "";
  const meta = `<div class="meta-grid">
    <div class="field"><div class="label">${esc(L("t.status"))}</div>${pselect("form.status", statusOptions(), f.status, { lg: mob, ariaLabel: L("t.status") })}</div>
    <div class="field"><div class="label">${esc(L("t.priority"))}</div>${pselect("form.priority", priorityOptions(), f.priority, { lg: mob, ariaLabel: L("t.priority") })}</div>
    <div class="field"><div class="label">${esc(L("t.assignee"))}</div>${pselect("form.assignee", assigneeOptions(true), f.assignee, { lg: mob, ariaLabel: L("t.assignee") })}</div>
    <div class="field"><div class="label">${esc(L("t.due"))}</div><div class="input${mob ? " m-input-48" : ""}"><span class="lead">${icon("calendar", 16, 1.9)}</span><input class="pin" type="date" lang="${S.lang}" data-bind="form.due" value="${esc(f.due || "")}" aria-label="${esc(L("t.due"))}"></div></div>
  </div>`;
  const visible = mob ? `<div class="helper" style="display:flex;align-items:center;gap:6px">${icon("users", 13, 1.9)}${esc(L("new.visible", { ws: S.ws }))}</div>` : "";
  return `<div class="${withDesc ? "form-stack" : ""}">${titleField}${descField}${meta}${visible}</div>`;
}

function inviteFields() {
  const f = S.form;
  const err = f.error;
  const msg = err === "invalid" ? L("inv.errInvalid") : err === "pending" ? L("inv.errPending") : err === "member" ? L("inv.errMember", { ws: S.ws }) : "";
  return `<div style="margin-top:18px;display:flex;flex-direction:column;gap:12px">
    ${fieldHtml({ label: esc(L("inv.email")), bind: "form.email", value: f.email || "", ph: "teammate@studio.co", lead: "mail", type: "email", state: msg ? "error" : "", helper: msg ? esc(msg) : esc(L("inv.helper")), helperCls: msg ? "error" : "", enter: "invite", autofocus: true, ariaLabel: L("inv.email") })}
    <div class="field"><div class="label">${esc(L("inv.role"))}</div><div class="d-assignee-lock"><span class="badge accent">${esc(T("role.member"))}</span><span style="color:var(--ink-600);font-weight:400;font-size:13px">${esc(L("inv.roleLocked"))}</span><span class="lock">${icon("lock", 14, 2)}</span></div><div class="helper">${esc(L("inv.roleHelp"))}</div></div>
  </div>`;
}

/* ---------- Dialogs ---------- */
function dialogNewTask() {
  return `<div class="dialog-wrap"><div class="scrim" data-act="close-dialog"></div>
    <div class="dialog wide" role="dialog" aria-modal="true" aria-labelledby="dlg-title" style="width:600px;padding:26px 28px 22px">
      <div class="flex items-start justify-between gap-4">
        <div><div class="kicker" style="color:var(--persimmon-700)">${esc(L("new.kicker"))}</div><h3 class="dialog-title" id="dlg-title" style="margin-top:6px">${esc(L("new.title"))}</h3></div>
        ${pibtn("x", { title: L("cf.close"), action: "close-dialog" })}
      </div>
      ${newTaskFields(true)}
      <div class="dialog-foot" style="margin-top:20px"><span class="foot-meta left hide-tb">${icon("users", 14, 1.9)}${esc(L("new.visible", { ws: S.ws }))}</span>${pbtn(esc(L("new.cancel")), { v: "secondary", action: "close-dialog" })}${pbtn(esc(L("new.create")), { v: "primary", ic: "plus", action: "create-task" })}</div>
    </div>
  </div>`;
}
function dialogInvite() {
  return `<div class="dialog-wrap"><div class="scrim" data-act="close-dialog"></div>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" style="width:500px;padding:26px 26px 22px">
      <div class="flex items-start justify-between gap-4"><div class="dialog-icon accent" style="margin-bottom:0">${icon("mail", 21, 1.9)}</div>${pibtn("x", { title: L("cf.close"), action: "close-dialog" })}</div>
      <div class="kicker" style="margin-top:16px">${esc(L("inv.kicker"))}</div>
      <h3 class="dialog-title" id="dlg-title" style="margin-top:6px">${esc(L("inv.title"))}</h3>
      <div class="dialog-body">${esc(L("inv.body", { ws: S.ws }))}</div>
      ${inviteFields()}
      <div class="dialog-foot" style="margin-top:20px">${pbtn(esc(L("inv.cancel")), { v: "secondary", action: "close-dialog" })}${pbtn(esc(L("inv.send")), { v: "primary", ic: "send", action: "send-invite" })}</div>
    </div>
  </div>`;
}
function dialogConfirm() {
  const d = S.dialog;
  let ic = "trash", kicker = "", title = "", body = "", label = "", action = "close-dialog";
  if (d.type === "confirm-trash") {
    ic = "trash"; kicker = L("cf.trashKicker"); title = L("cf.trashTitle");
    body = esc(L("cf.trashBody", { title: d.title, ws: S.ws })).replace(esc(d.title), `<b>${esc(d.title)}</b>`);
    label = L("cf.trashBtn"); action = "do-trash";
  } else if (d.type === "confirm-delete") {
    ic = "alert-triangle"; kicker = L("cf.permKicker"); title = L("cf.permTitle");
    body = esc(L("cf.permBody", { title: d.title })).replace(esc(d.title), `<b>${esc(d.title)}</b>`);
    label = L("cf.permBtn"); action = "do-delete";
  } else if (d.type === "confirm-remove") {
    ic = "alert-triangle"; kicker = L("cf.removeKicker"); title = L("cf.removeTitle", { name: memberName(d.key), ws: S.ws });
    body = esc(L("cf.removeBody", { name: memberName(d.key), ws: S.ws })).replace(esc(memberName(d.key)), `<b>${esc(memberName(d.key))}</b>`);
    label = L("cf.removeBtn"); action = "do-remove";
  }
  return `<div class="dialog-wrap"><div class="scrim" data-act="close-dialog"></div>
    <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
      <div class="dialog-icon danger">${icon(ic, 21, 1.9)}</div>
      <div class="kicker">${esc(kicker)}</div>
      <h3 class="dialog-title" id="dlg-title" style="margin-top:6px">${esc(title)}</h3>
      <div class="dialog-body">${body}</div>
      <div class="dialog-foot">${pbtn(esc(L("cf.cancel")), { v: "secondary", action: "close-dialog" })}${pbtn(esc(label), { v: "danger", ic: "trash", action })}</div>
    </div>
  </div>`;
}
function dialogHtml() {
  const d = S.dialog;
  if (!d) return "";
  if (d.type === "new-task") return dialogNewTask();
  if (d.type === "invite") return dialogInvite();
  return dialogConfirm();
}

/* ---------- Desktop overlay stack ---------- */
function overlayHtml() {
  let out = "";
  if (S.route.name === "task" && S.draft && S.tasks.some((x) => x.id === S.draft.id)) {
    out += `<div class="scrim" style="background:rgba(21,19,16,.46)" data-act="close-task"></div>${drawerHtml()}`;
  }
  if (S.menu?.type === "filters") out += filtersPopHtml();
  if (S.menu?.type === "member") {
    out += `<div class="soft-scrim" data-act="close-menu"></div><div class="menu" role="menu" style="top:${Number(S.menu.top)}px;right:${Number(S.menu.right)}px">
      <div class="menu-label">${esc(memberName(S.menu.key))}</div>
      <button type="button" class="menu-item danger" role="menuitem" data-act="ask-remove" data-key="${esc(S.menu.key)}">${icon("user", 16, 1.9)}<span>${esc(L("mem.remove"))}</span></button>
    </div>`;
  }
  if (S.dialog) out += dialogHtml();
  return out;
}

function viewDesktop() {
  const active = activeNav();
  const tb = S.bp === "tablet";
  const portrait = tb && window.innerWidth < 900;
  return `<div class="frame proto-root${tb ? " tb" : ""}${portrait ? " tb-portrait" : ""}">
    <div class="shell">${sidebarHtml(active)}<div class="main"><div id="page">${pageHtml(active)}</div></div></div>
    ${overlayHtml()}
  </div>`;
}

/* ==========================================================================
   9. Mobile views (390 × 844 target; fluid from 320 to 767)
   ========================================================================== */
function mTopHtml() {
  const m = members[S.user];
  return `<div class="m-top">
    <div class="ws"><span class="logo sm"><span class="mark">T</span></span><span class="nm truncate">${esc(S.ws)}</span></div>
    <div class="right">
      ${pibtn("search", { s: "sm", title: L("m.search"), action: "m-search" })}
      ${pibtn("sliders", { s: "sm", title: L("m.openSettings"), action: "go", data: { to: "settings" } })}
      <button type="button" class="ibtn sm" style="padding:0;border:0;background:transparent" data-act="go" data-to="settings" title="${esc(m.name)}" aria-label="${esc(m.name)}">${avatar(m, "sm")}</button>
    </div>
  </div>`;
}
function bottomNavHtml(active) {
  const owner = isOwner();
  const items = [
    { key: "board", ic: "columns", label: T("nav.board") },
    { key: "my", ic: "check-circle", label: T("nav.my") },
    { key: "members", ic: "users", label: T("nav.members") },
    owner ? { key: "trash", ic: "trash", label: T("nav.trash") } : { key: "settings", ic: "sliders", label: T("nav.settings") }
  ];
  return `<nav class="bnav">${items.map((it) => `<a class="bnav-item${it.key === active ? " on" : ""}" href="#/${it.key}" data-nav="${it.key}"><span class="ic">${icon(it.ic, 19, 1.9)}</span><span>${esc(it.label)}</span></a>`).join("")}</nav>`;
}

function mobileResultsHtml() {
  const list = filteredTasks();
  if (S.tasks.length === 0) {
    return `<div class="mob-empty">${emptyStateCard({
      tone: "accent", ic: "inbox", kicker: L("board.freshKicker"), title: L("board.freshTitle"), body: L("board.freshBody"),
      actions: `${pbtn(esc(L("board.freshCta")), { v: "primary", ic: "plus", action: "new-task" })}${pbtn(esc(L("board.freshInvite")), { v: "secondary", ic: "users", action: "go", data: { to: "members" } })}`
    })}</div>`;
  }
  if (!list.length) {
    return `<div class="mob-empty">${emptyStateCard({ tone: "accent", ic: "search", kicker: T("board.title"), title: L("state.noMatch.title"), body: L("state.noMatch.body"), actions: pbtn(esc(L("state.clearFilters")), { v: "secondary", ic: "rotate-ccw", action: "clear-filters" }) })}</div>`;
  }
  return `<div class="m-cards">${list.map(taskCardHtml).join("")}</div>`;
}

function mBoardHtml() {
  const f = S.filters;
  const overdueN = S.tasks.filter((x) => x.status !== "done" && x.due && x.due < TODAY).length;
  const progN = S.tasks.filter((x) => x.status === "in_progress").length;
  const mineN = S.tasks.filter((x) => x.createdBy === S.user || x.assignee === S.user).length;
  const fc = filterCount();
  const tabs = `<button type="button" class="m-tab${f.scope !== "mine" && !(f.quick && f.quick !== "overdue") ? " on" : ""}" data-act="m-tab" data-v="all">${esc(T("board.all"))}<span class="n">${S.tasks.length}</span></button>
    <button type="button" class="m-tab${f.scope === "mine" && !f.quick ? " on" : ""}" data-act="m-tab" data-v="mine">${esc(T("board.mine"))}<span class="n">${mineN}</span></button>
    <button type="button" class="m-tab${f.quick === "overdue" ? " on" : ""}" data-act="m-tab" data-v="overdue"><span class="sdot todo"></span>${esc(T("qf.overdue"))}<span class="n">${overdueN}</span></button>`;
  const searchRow = S.mSearch
    ? `<div class="m-search-row"><div class="search">${icon("search", 16, 2)}<input class="pin" data-bind="filters.search" data-autofocus value="${esc(f.search)}" placeholder="${esc(T("action.search"))}" aria-label="${esc(T("action.search"))}" autocomplete="off"></div>${pibtn("x", { cls: "outline", title: T("action.clear"), action: "clear-search" })}</div>`
    : "";
  const sub = L("board.subMobile", { active: S.tasks.length, progress: progN, overdue: overdueN });
  return `${mTopHtml()}
    <div class="m-scroll with-nav">
      <div class="m-head">
        <div><div class="kicker" style="color:var(--ink-500)">${esc(L("board.kicker", { ws: S.ws, date: longDate() }))}</div><h1 class="m-title">${esc(T("board.title"))}</h1><p class="m-sub">${esc(sub)}</p></div>
        <button type="button" class="m-icon-btn${fc ? " accent" : ""}" data-act="open-sheet" data-sheet="filters" title="${esc(L("filter.button"))}" aria-label="${esc(L("filter.button"))}" style="margin-top:6px;position:relative">${icon("sliders", 18, 1.9)}${fc ? `<span style="position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:999px;background:var(--persimmon-600);color:#fff;font-family:var(--font-mono);font-size:10px;font-weight:600;display:grid;place-items:center">${fc}</span>` : ""}</button>
      </div>
      <div class="m-tabs">${tabs}</div>
      ${searchRow}
      <div id="m-results">${mobileResultsHtml()}</div>
    </div>
    <button type="button" class="fab" data-act="new-task" aria-label="${esc(T("action.newTask"))}">${icon("plus", 24, 2.2)}</button>
    ${bottomNavHtml(activeNav() === "my" ? "my" : "board")}`;
}

function mTaskHtml() {
  const task = S.tasks.find((x) => x.id === S.draft.id);
  if (!task) return mBoardHtml();
  const d = S.draft;
  const editable = canEditTask(S.user, task);
  const deletable = canDeleteTask(S.user, task);
  const assignable = canChangeAssignee(S.user, task);
  const top = `<div class="m-detail-top">${pibtn("chevron-left", { title: L("t.play"), action: "close-task" })}<div class="mid"><span class="kicker" style="color:var(--ink-500)">${esc(L("t.task"))} · ${esc(task.id)}</span>${badgeStatus(d.status, S.lang)}</div>${pibtn("link", { s: "sm", title: L("t.copyLink"), action: "copy-link", data: { id: task.id } })}${pibtn("x", { s: "sm", title: L("t.close"), action: "close-task" })}</div>`;
  if (editable) {
    const trashBtn = deletable
      ? `<button type="button" class="btn danger-soft" style="width:40px;padding:0" data-act="ask-trash" data-id="${esc(task.id)}" title="${esc(L("t.moveTrash"))}" aria-label="${esc(L("t.moveTrash"))}">${icon("trash", 17, 2)}</button>`
      : `<div class="foot-meta" style="min-width:0">${icon("user", 14, 1.9)}<span class="truncate">${esc(L("t.createdBy"))} <b>${esc(memberName(task.createdBy))}</b></span></div>`;
    return `${top}
      <div class="m-scroll" style="padding-bottom:104px"><div class="m-detail-body" style="flex:none;overflow:visible">${taskEditorBody(task, { assignable, mob: true })}</div></div>
      <div class="m-foot">${trashBtn}<span class="spacer"></span>${pbtn(esc(L("t.save")), { v: "primary", action: "save-draft" })}</div>`;
  }
  return `${top}
    <div class="m-scroll" style="padding-bottom:150px"><div class="m-detail-body" style="flex:none;overflow:visible">${taskReadBody(task, { mob: true })}</div></div>
    <div class="m-foot" style="align-items:flex-start"><div class="ro-note" style="flex:1;background:var(--paper-150)">${icon("eye", 16, 1.9)}<span><b style="color:var(--ink-900)">${esc(L("t.roTitle"))}</b> ${esc(L("t.roBody", { ws: S.ws }))}</span></div></div>`;
}

function mMembersHtml() {
  const owner = isOwner();
  const n = S.memberKeys.length;
  const rows = S.memberKeys.map((k) => {
    const m = members[k];
    const isO = m.role === "owner";
    const trailing = isO
      ? `<span class="badge accent">${icon("key", 11, 2.2)}${esc(T("role.owner"))}</span>`
      : owner
        ? `<span class="badge neutral">${esc(T("role.member"))}</span>${pibtn("more-horizontal", { s: "sm", title: L("mem.rowActions"), action: "m-member-menu", data: { key: k } })}`
        : `<span class="badge neutral">${esc(T("role.member"))}</span>`;
    return `<div class="m-panel-row">
      ${avatar(m, "lg")}
      <div style="flex:1;min-width:0">
        <div class="flex items-center" style="gap:6px"><span class="truncate" style="font-size:14px;line-height:20px;font-weight:600;color:var(--ink-900)">${esc(m.name)}</span>${k === S.user ? `<span class="pill-note accent" style="height:18px;padding:0 6px;font-size:10px;flex:none">${esc(L("mem.you"))}</span>` : ""}</div>
        ${owner ? `<div class="sm c3 truncate" style="margin-top:1px">${esc(m.email)}</div>` : ""}
      </div>
      ${trailing}
    </div>`;
  }).join("");
  const pending = owner
    ? `<div class="m-section-label" style="margin:4px 0 -4px">${esc(L("m.pendingN", { n: S.invites.length }))}</div>${S.invites.length
        ? `<div class="m-panel">${S.invites.map((inv) => `<div class="m-panel-row" style="align-items:flex-start">
            <span class="tile amber" style="width:36px;height:36px;border-radius:10px">${icon("mail", 17, 1.9)}</span>
            <div style="flex:1;min-width:0">
              <div class="ui-m truncate" style="font-weight:600;color:var(--ink-900);font-size:13.5px">${esc(inv.email)}</div>
              <div class="sm c3" style="margin-top:2px;font-size:12px">${esc(L("mem.invitedMeta", { name: memberName(inv.invitedBy), when: inv.sent[S.lang], date: inv.expires[S.lang] }))}</div>
              <div class="mob-row-actions">${pbtn(esc(L("mem.resend")), { v: "secondary", s: "sm", ic: "refresh", action: "resend-invite", data: { email: inv.email } })}${pbtn(esc(L("mem.revoke")), { v: "ghost", s: "sm", action: "revoke-invite", data: { email: inv.email } })}</div>
            </div>
          </div>`).join("")}</div>`
        : `<div class="pending-empty">${esc(L("mem.noPending"))}</div>`}`
    : "";
  return `${mTopHtml()}
    <div class="m-scroll with-nav">
      <div class="m-head"><div><div class="kicker" style="color:var(--ink-500)">${esc(L("mem.kicker", { ws: S.ws }))}</div><h1 class="m-title">${esc(T("members.title"))}</h1><p class="m-sub">${esc(owner ? L("m.nMembers", { n }) : L("mem.subMember", { n }))}</p></div></div>
      <div class="m-sec">
        <div class="m-panel">${rows}</div>
        ${pending}
        ${owner
          ? `<div style="display:flex;gap:8px">${pbtn(esc(L("mem.invite")), { v: "primary", s: "lg", block: true, ic: "plus", action: "open-sheet", data: { sheet: "invite" } })}</div>`
          : `<div class="ro-note">${icon("eye", 16, 1.9)}<span>${esc(L("m.readOnlyTeam"))}</span></div>`}
      </div>
    </div>
    ${bottomNavHtml("members")}`;
}

function mTrashHtml(denied) {
  if (denied) {
    return `${mTopHtml()}<div class="m-scroll with-nav"><div class="mob-empty">${emptyStateCard({
      tone: "danger", ic: "lock", kicker: L("denied.kicker"), title: L("denied.title"), body: L("denied.body"),
      actions: pbtn(esc(L("denied.btn")), { v: "primary", ic: "columns", action: "go", data: { to: "board" } })
    })}</div></div>${bottomNavHtml("")}`;
  }
  const rows = S.trash.map((it) => `<div class="m-panel-row" style="align-items:flex-start;padding:13px 12px">
    <span class="tile danger" style="width:36px;height:36px;border-radius:10px">${icon("trash", 17, 1.8)}</span>
    <div style="flex:1;min-width:0">
      <div style="font-size:14px;line-height:20px;font-weight:500;color:var(--ink-900)">${esc(it.title)}</div>
      <div class="sm c3" style="margin-top:3px;font-size:12px">${esc(T("trash.deletedBy"))} ${esc(memberName(it.deletedBy))} · ${esc(it.when[S.lang])} · ${esc(it.id)}</div>
      <div class="mob-row-actions">${pbtn(esc(T("trash.restore")), { v: "secondary", s: "sm", ic: "rotate-ccw", action: "restore", data: { id: it.id } })}${pbtn(esc(T("trash.delete")), { v: "danger-soft", s: "sm", ic: "trash", action: "ask-delete", data: { id: it.id } })}</div>
    </div>
  </div>`).join("");
  const body = S.trash.length
    ? `<div class="m-sec">
        <div class="m-section-label" style="margin:0">${esc(L("m.trashDeleted", { n: S.trash.length }))}</div>
        <div class="m-panel">${rows}</div>
        <div class="ro-note">${icon("shield", 16, 1.9)}<span>${L("m.trashRestoreNote")}</span></div>
      </div>`
    : `<div class="mob-empty">${emptyStateCard({ tone: "", ic: "trash", kicker: L("trash.emptyKicker"), title: L("trash.emptyTitle"), body: L("trash.emptyBody") })}</div>`;
  return `${mTopHtml()}
    <div class="m-scroll with-nav">
      <div class="m-head"><div><div class="kicker" style="color:var(--persimmon-700)">${esc(L("trash.kicker", { ws: S.ws }))}</div><h1 class="m-title">${esc(T("trash.title"))}</h1><p class="m-sub">${esc(T("trash.sub"))}</p></div></div>
      ${body}
    </div>
    ${bottomNavHtml("trash")}`;
}

function mSettingsHtml() {
  const owner = isOwner();
  const m = members[S.user];
  const f = settingsForm();
  const profile = `<div class="m-section-label" style="margin:8px 0 -4px">${esc(L("m.profile"))}</div>
    <div class="m-panel" style="padding:14px 12px;display:flex;flex-direction:column;gap:12px">
      <div class="field"><div class="label">${esc(L("set.displayName"))}</div><div class="input m-input-48${f.errName ? " error" : ""}"><input class="pin" data-bind="form.displayName" value="${esc(f.displayName ?? m.name)}" maxlength="80" data-enter="save-profile" aria-label="${esc(L("set.displayName"))}" autocomplete="off"></div>${f.errName ? `<div class="helper error">${esc(L("set.errDisplay"))}</div>` : ""}</div>
      <div class="field"><div class="label">${esc(L("set.email"))}</div><div class="input m-input-48 disabled"><span class="val">${esc(m.email)}</span><span class="trail">${icon("lock", 14, 2)}</span></div></div>
      ${pbtn(esc(L("set.saveProfile")), { v: "secondary", s: "lg", block: true, action: "save-profile" })}
    </div>`;
  const language = `<div class="m-section-label" style="margin:8px 0 -4px">${esc(L("m.language"))}</div>
    <div class="m-panel" style="padding:14px 12px;display:flex;flex-direction:column;gap:10px">
      <div class="seg" role="group" aria-label="${esc(L("set.lang"))}">
        <button type="button" class="opt${S.lang === "en" ? " on" : ""}" data-act="set-lang" data-lang="en" style="flex:1;justify-content:center">${esc(L("set.langEn"))}</button>
        <button type="button" class="opt${S.lang === "id" ? " on" : ""}" data-act="set-lang" data-lang="id" style="flex:1;justify-content:center">${esc(L("set.langId"))}</button>
      </div>
      <div class="helper">${esc(L("set.langHelp"))}</div>
      <div class="flex items-center gap-2" style="flex-wrap:wrap"><span class="kicker" style="font-size:10px">${esc(L("set.preview"))}</span>${badgeStatus("todo", S.lang)}${badgeStatus("in_progress", S.lang)}${badgeStatus("done", S.lang)}</div>
    </div>`;
  const workspace = owner
    ? `<div class="m-section-label" style="margin:8px 0 -4px">${esc(L("set.ws"))}</div>
      <div class="m-panel" style="padding:14px 12px;display:flex;flex-direction:column;gap:12px">
        <div class="field"><div class="label">${esc(L("set.wsLabel"))}</div><div class="input m-input-48${f.errWs ? " error" : ""}"><input class="pin" data-bind="form.wsName" value="${esc(f.wsName ?? S.ws)}" maxlength="80" data-enter="save-ws" aria-label="${esc(L("set.wsLabel"))}" autocomplete="off"></div>${f.errWs ? `<div class="helper error">${esc(L("set.errName"))}</div>` : ""}</div>
        ${pbtn(esc(L("set.saveName")), { v: "primary", s: "lg", block: true, action: "save-ws" })}
        <div class="helper">${esc(L("set.ownerOnly"))}</div>
      </div>`
    : `<div class="m-section-label" style="margin:8px 0 -4px">${esc(L("set.ws"))}</div>
      <div class="m-panel" style="padding:14px 12px;display:flex;flex-direction:column;gap:8px">
        <div class="label">${esc(L("set.wsMemberLabel"))}</div>
        <div class="d-assignee-lock" style="height:46px;border-radius:12px;padding:0 9px 0 11px"><span>${esc(S.ws)}</span><span class="lock">${icon("lock", 14, 2)}</span></div>
        <div class="helper">${esc(L("set.renameHelp", { name: ownerName() }))}</div>
      </div>
      <div class="ro-note">${icon("eye", 16, 1.9)}<span>${esc(L("set.ownerCardNote", { name: ownerName() }))}</span></div>`;
  return `${mTopHtml()}
    <div class="m-scroll with-nav">
      <div class="m-head"><div><div class="kicker" style="color:var(--ink-500)">${esc(owner ? L("set.kicker", { ws: S.ws }) : L("set.kickerMember", { ws: S.ws }))}</div><h1 class="m-title">${esc(owner ? L("set.title") : L("m.account"))}</h1><p class="m-sub">${esc(owner ? L("set.sub") : L("set.subMember"))}</p></div></div>
      <div class="m-sec">
        ${profile}
        ${language}
        ${workspace}
        <div style="display:flex;gap:8px;margin-top:4px">${pbtn(esc(L("m.signOut")), { v: "ghost", s: "lg", block: true, ic: "log-out", action: "sign-out" })}</div>
      </div>
    </div>
    ${bottomNavHtml("settings")}`;
}

/* ---------- Mobile sheets ---------- */
function sheetFilters() {
  const f = S.filters;
  const total = S.tasks.length;
  const n = filteredTasks().length;
  const c = quickCounts();
  const q = (key, label) => `<button type="button" class="m-chip${f.quick === key ? " on" : ""}" data-act="toggle-quick" data-q="${key}">${esc(label)}</button>`;
  const prios = ["high", "medium", "low"].map((p) => `<button type="button" class="m-chip${f.priority === p ? " on" : ""}" data-act="toggle-priority" data-p="${p}">${esc(T("priority." + p))}</button>`).join("");
  const people = [
    `<button type="button" class="m-chip${!f.assignee ? " on" : ""}" data-act="toggle-assignee" data-k="anyone">${esc(L("filter.anyone"))}</button>`,
    `<button type="button" class="m-chip${f.assignee === "none" ? " on" : ""}" data-act="toggle-assignee" data-k="none">${esc(L("t.unassigned"))}</button>`,
    ...S.memberKeys.map((k) => `<button type="button" class="m-chip${f.assignee === k ? " on" : ""}" data-act="toggle-assignee" data-k="${k}">${avatar(k, "xs")}${esc(members[k].name.split(" ")[0])}</button>`)
  ].join("");
  return `<div class="mob-scrim" data-act="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(L("m.filtersTitle"))}">
      <div class="sheet-handle"></div>
      <div class="flex items-center justify-between" style="margin-bottom:4px"><h3 class="m-sheet-title">${esc(L("m.filtersTitle"))}</h3><button type="button" class="fp-link" data-act="clear-filters">${esc(L("m.clearAll"))}</button></div>
      <div class="m-section-label">${esc(L("m.quickFilters"))}</div>
      <div class="m-chip-row">${q("assigned", T("qf.assigned"))}${q("created", T("qf.created"))}${q("overdue", T("qf.overdue"))}${q("today", T("qf.today"))}</div>
      <div class="m-section-label">${esc(L("filter.priority"))}</div>
      <div class="m-chip-row">${prios}</div>
      <div class="m-section-label">${esc(L("filter.assignee"))}</div>
      <div class="m-chip-row">${people}</div>
      <div class="flex items-center justify-between" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--paper-200);gap:10px">
        <span class="helper" style="font-weight:500;color:var(--ink-700)">${esc(L("m.match", { n, total }))}</span>
        ${pbtn(esc(n === 1 ? L("m.showOne") : L("m.showN", { n })), { v: "primary", s: "lg", action: "close-sheet" })}
      </div>
    </div>`;
}
function sheetQuickAdd() {
  return `<div class="mob-scrim" data-act="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(L("new.kicker"))}">
      <div class="sheet-handle"></div>
      <div class="flex items-center justify-between" style="margin-bottom:10px"><h3 class="m-sheet-title">${esc(L("new.kicker"))}</h3>${pibtn("x", { title: L("cf.close"), action: "close-sheet" })}</div>
      <p class="sm c2" style="margin:0 0 12px">${esc(L("new.captureHint"))}</p>
      ${newTaskFields(false)}
      <div class="m-sheet-actions">${pbtn(esc(L("new.cancel")), { v: "secondary", s: "lg", block: true, action: "close-sheet" })}${pbtn(esc(L("new.submit")), { v: "primary", s: "lg", block: true, ic: "plus", action: "create-task" })}</div>
    </div>`;
}
function sheetInvite() {
  const f = S.form || (S.form = { for: "invite", email: "", error: null });
  return `<div class="mob-scrim" data-act="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(L("m.inviteTitle"))}">
      <div class="sheet-handle"></div>
      <div class="flex items-center justify-between" style="margin-bottom:6px"><h3 class="m-sheet-title">${esc(L("m.inviteTitle"))}</h3>${pibtn("x", { title: L("cf.close"), action: "close-sheet" })}</div>
      <p class="sm c2" style="margin:0 0 12px">${esc(L("inv.body", { ws: S.ws }))}</p>
      ${inviteFields()}
      <div class="m-sheet-actions">${pbtn(esc(L("inv.cancel")), { v: "secondary", s: "lg", block: true, action: "close-sheet" })}${pbtn(esc(L("inv.send")), { v: "primary", s: "lg", block: true, ic: "send", action: "send-invite" })}</div>
    </div>`;
}
function sheetMemberMenu() {
  const key = S.sheetKey;
  return `<div class="mob-scrim" data-act="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(memberName(key))}">
      <div class="sheet-handle"></div>
      <h3 class="m-sheet-title" style="margin-bottom:10px">${esc(memberName(key))}</h3>
      <button type="button" class="sheet-opt" style="width:100%;border:0;background:transparent;text-align:left" data-act="ask-remove" data-key="${esc(key)}">${icon("user", 18, 1.9)}<span class="ot" style="color:var(--red-700)">${esc(L("mem.remove"))}</span></button>
      <div class="m-sheet-actions">${pbtn(esc(L("cf.cancel")), { v: "secondary", s: "lg", block: true, action: "close-sheet" })}</div>
    </div>`;
}

function mobileOverlaysHtml() {
  let out = "";
  if (S.sheet === "filters") out += sheetFilters();
  if (S.sheet === "quickadd") out += sheetQuickAdd();
  if (S.sheet === "invite") out += sheetInvite();
  if (S.sheet === "member-menu") out += sheetMemberMenu();
  if (S.dialog) out += dialogHtml();
  return out;
}

function viewMobile() {
  const inner = S.route.name === "task" ? mTaskHtml() : activeNav() === "members" ? mMembersHtml() : (activeNav() === "trash" || activeNav() === "trash-denied") ? mTrashHtml(activeNav() === "trash-denied") : activeNav() === "settings" ? mSettingsHtml() : mBoardHtml();
  return `<div class="frame proto-root mobv"><div class="mob-app">${inner}${mobileOverlaysHtml()}</div></div>`;
}

/* ==========================================================================
   10. Prototype dock (harness — not part of the product UI)
   ========================================================================== */
function dockHtml() {
  const authed = !!S.user && !!members[S.user];
  const personas = S.memberKeys.map((k) => {
    const m = members[k];
    return `<button type="button" class="dock-persona${S.user === k ? " on" : ""}" data-act="dock-persona" data-key="${k}">
      ${avatar(m, "sm")}<span class="dp-who">${esc(m.name)}<span class="dp-role">${esc(L(m.role === "owner" ? "dock.owner" : "dock.member"))}${S.pendingJoin && S.user === k ? " · " + esc(L("dock.ninaPending")) : ""}</span></span>${S.user === k && !S.pendingJoin ? `<span class="dp-cur">${esc(L("dock.current"))}</span>` : ""}
    </button>`;
  }).join("");
  const panel = S.dockOpen
    ? `<div class="dock-panel" role="dialog" aria-label="${esc(L("dock.title"))}">
        <div class="dp-head"><div class="dp-title">${esc(L("dock.title"))}</div><button type="button" class="dp-close" data-act="dock-close" aria-label="${esc(L("dock.close"))}">${icon("x", 16, 2)}</button></div>
        <p class="dp-note">${esc(L("dock.note"))}</p>
        <div class="dp-label">${esc(L("dock.persona"))}</div>
        <div class="dp-list">${personas}</div>
        <div class="dp-label">${esc(L("dock.language"))}</div>
        <div class="dp-chips">
          <button type="button" class="dock-chip${S.lang === "en" ? " on" : ""}" data-act="set-lang" data-lang="en">English</button>
          <button type="button" class="dock-chip${S.lang === "id" ? " on" : ""}" data-act="set-lang" data-lang="id">Bahasa Indonesia</button>
        </div>
        <div class="dp-label">${esc(L("dock.jump"))}</div>
        <div class="dp-chips">
          <button type="button" class="dock-chip" data-act="dock-jump" data-to="sign-in">${esc(L("dock.signIn"))}</button>
          <button type="button" class="dock-chip" data-act="dock-jump" data-to="invite">${esc(L("dock.invite"))}</button>
          <button type="button" class="dock-chip" data-act="dock-jump" data-to="onboarding">${esc(L("dock.onboarding"))}</button>
        </div>
        <div class="dp-foot">
          ${authed ? `<button type="button" class="dock-act" data-act="sign-out">${icon("log-out", 14, 2)}${esc(L("dock.signOut"))}</button>` : ""}
          <button type="button" class="dock-act warn" data-act="dock-reset">${icon("refresh", 14, 2)}${esc(L("dock.reset"))}</button>
        </div>
      </div>`
    : "";
  return `${panel}<button type="button" class="dock-btn" data-act="dock-toggle" aria-expanded="${S.dockOpen ? "true" : "false"}">${icon("sliders", 14, 2)}${esc(L("dock.button"))}</button>`;
}
function renderDock() { if (dockEl) dockEl.innerHTML = dockHtml(); }

/* ==========================================================================
   11. Render
   ========================================================================== */
function viewHtml() {
  const name = S.route?.name || "sign-in";
  if (["sign-in", "sign-up", "check-email", "onboarding", "invite"].includes(name)) return viewAuth();
  if (S.bp === "mobile") return viewMobile();
  return viewDesktop();
}
function render(focus = false) {
  document.documentElement.lang = S.lang;
  document.body.dataset.bp = S.bp;
  document.body.dataset.view = ["sign-in", "sign-up", "check-email", "onboarding", "invite"].includes(S.route?.name) ? "auth" : "app";
  app.innerHTML = viewHtml();
  app.querySelectorAll("textarea.title-area").forEach(autoGrow);
  renderDock();
  if (focus) {
    const el = app.querySelector("[data-autofocus]");
    if (el) {
      el.focus();
      if (el.tagName === "INPUT" && el.type !== "date" && el.type !== "password" && el.value) { try { el.select(); } catch { /* noop */ } }
    }
  }
}
function paintPage() {
  if (S.bp === "mobile") { paintResults(); return; }
  const el = document.getElementById("page");
  if (el) el.innerHTML = pageHtml();
}
function paintResults() {
  const list = filteredTasks();
  if (S.bp === "mobile") {
    const el = document.getElementById("m-results");
    if (el) el.innerHTML = mobileResultsHtml();
    return;
  }
  const el = document.getElementById("results");
  if (el) el.innerHTML = resultsHtml(activeNav(), list);
}

/* ==========================================================================
   12. Domain actions
   ========================================================================== */
function setLang(lang) {
  if (lang !== "en" && lang !== "id") return;
  if (S.lang === lang) { if (S.dockOpen && S.bp !== "desktop") renderDock(); return; }
  S.lang = lang;
  saveLang(lang);
  toast(pt(lang, lang === "en" ? "toast.langEn" : "toast.langId"));
  render();
}

function signedInAs(key) {
  S.user = key; S.persona = key; S.pendingJoin = false; S.inviteFlow = false; S.pendingAuth = null; S.form = null; S.dialog = null; S.menu = null; S.sheet = null;
  S.filters = defaultFilters();
  go("board");
}

function doSignIn() {
  const f = S.form || {};
  const email = (f.email || "").trim().toLowerCase();
  const existing = S.memberKeys.find((k) => members[k].email.toLowerCase() === email);
  if (existing) { signedInAs(existing); return; }
  if (email) {
    const inv = S.invites.find((i) => i.email.toLowerCase() === email);
    if (inv) { startPendingJoin(inv, null); return; }
  }
  const fallback = S.persona && S.memberKeys.includes(S.persona) ? S.persona : S.memberKeys[0];
  signedInAs(fallback);
}

function doSignUp() {
  const f = S.form || {};
  if ((f.password || "").length < 8) { f.error = "password"; render(true); return; }
  const name = (f.name || "").trim() || "Raka Wijaya";
  const email = (f.email || "").trim().toLowerCase() || "raka@studionorth.co";
  S.pendingAuth = { name, email };
  go("check-email");
}

function inviteeFor(inv, name) {
  const email = inv.email;
  const local = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  const pretty = local.replace(/\b\w/g, (c) => c.toUpperCase()) || "New Member";
  const finalName = email.toLowerCase() === "nina@studionorth.co" ? name || "Nina Rahmawati" : name || pretty;
  const key = local.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + S.memberKeys.length;
  return { key, name: finalName, email, role: "member", initials: initialsOf(finalName), av: "av-nr" };
}

function startPendingJoin(inv, name) {
  const info = inviteeFor(inv, name);
  members[info.key] = info;
  S.user = info.key; S.persona = info.key; S.pendingJoin = true; S.inviteFlow = true; S.inviteEmail = inv.email; S.form = null; S.pendingAuth = null;
  go("invite");
}

function verifiedEmail() {
  const pa = S.pendingAuth;
  if (!pa) { go("sign-in"); return; }
  const inv = S.invites.find((i) => i.email.toLowerCase() === pa.email.toLowerCase());
  const exists = S.memberKeys.some((k) => members[k].email.toLowerCase() === pa.email.toLowerCase());
  if (inv && !exists) { startPendingJoin(inv, pa.name); return; }
  S.pendingAuth = pa;
  if (!S.form || S.form.for !== "onboarding") S.form = { for: "onboarding", ws: "", error: null };
  go("onboarding");
}

function createWorkspace() {
  const f = S.form || {};
  const name = (f.ws || "").trim();
  if (!name || name.length > 80) { f.error = "ws"; render(true); return; }
  const pa = S.pendingAuth || { name: "Raka Wijaya", email: "raka@studionorth.co" };
  S.ws = name;
  tasks.splice(0, tasks.length);
  S.trash = []; S.invites = []; S.activity = {}; S.taskSeq = 1;
  S.memberKeys = ["raka"];
  Object.keys(members).forEach((k) => { if (k !== "raka") delete members[k]; });
  members.raka.name = pa.name || "Raka Wijaya";
  members.raka.email = pa.email;
  members.raka.initials = initialsOf(members.raka.name);
  S.user = "raka"; S.persona = "raka"; S.pendingAuth = null; S.pendingJoin = false; S.inviteFlow = false;
  S.filters = defaultFilters(); S.form = null; S.base = "board";
  toast(L("toast.wsReady", { ws: name }));
  go("board");
}

function joinInvite() {
  const email = (members[S.user]?.email || "").toLowerCase();
  const inv = S.invites.find((i) => i.email.toLowerCase() === email);
  if (!inv) { S.pendingJoin = false; render(); return; }
  if (!S.memberKeys.includes(S.user)) S.memberKeys.push(S.user);
  S.invites = S.invites.filter((i) => i !== inv);
  S.pendingJoin = false; S.inviteFlow = false; S.pendingAuth = null; S.form = null; S.persona = S.user;
  S.filters = defaultFilters();
  toast(L("invite.joined", { ws: S.ws }));
  go("board");
}
function declineInvite() {
  if (S.user && !S.memberKeys.includes(S.user)) delete members[S.user];
  S.user = null; S.pendingJoin = false; S.inviteFlow = false; S.form = null;
  go("sign-in");
}
function switchAccount() {
  S.user = null; S.pendingJoin = false; S.form = null;
  go("invite");
}
function backSignIn() {
  S.user = null; S.pendingJoin = false; S.inviteFlow = false; S.form = null;
  go("sign-in");
}

function signOut() {
  S.user = null; S.form = null; S.dialog = null; S.menu = null; S.sheet = null; S.draft = null; S.pendingJoin = false; S.inviteFlow = false;
  S.filters = defaultFilters(); S.dockOpen = false;
  toast(L("toast.signedOut"));
  go("sign-in");
}

function setPersona(key) {
  if (!members[key] || S.pendingJoin) {
    if (S.pendingJoin && S.user && !S.memberKeys.includes(S.user)) delete members[S.user];
  }
  if (!S.memberKeys.includes(key)) return;
  S.user = key; S.persona = key; S.pendingJoin = false; S.inviteFlow = false; S.dockOpen = false;
  S.form = null; S.dialog = null; S.menu = null; S.sheet = null; S.draft = null; S.base = "board";
  S.filters = defaultFilters();
  go("board");
}

function resetDemo() {
  const lang = S.lang;
  S = freshState();
  S.lang = lang; S.bp = bpNow(); S.dockOpen = false;
  toast(L("toast.reset"));
  navigate("#/sign-in");
}

function dockJump(to) {
  S.dockOpen = false; S.form = null; S.dialog = null; S.menu = null; S.sheet = null; S.draft = null; S.pendingJoin = false;
  if (to === "sign-in") {
    S.user = null; S.inviteFlow = false; S.pendingAuth = null; S.filters = defaultFilters();
    go("sign-in");
  } else if (to === "invite") {
    S.user = null; S.pendingAuth = null; S.inviteFlow = true;
    const latest = S.invites[S.invites.length - 1];
    if (latest) S.inviteEmail = latest.email; else if (!S.invites.length) { S.invites.push({ email: pendingInvite.email, invitedBy: pendingInvite.invitedBy, sent: { en: "2 days ago", id: "2 hari lalu" }, expires: { ...INVITE_DATE } }); S.inviteEmail = pendingInvite.email; }
    go("invite");
  } else if (to === "onboarding") {
    S.user = null; S.inviteFlow = false; S.pendingAuth = { name: "Raka Wijaya", email: "raka@studionorth.co" };
    S.form = { for: "onboarding", ws: "", error: null };
    go("onboarding");
  }
}

/* ---------- Filters ---------- */
function afterFilterChange() {
  if (S.menu?.type === "filters" || S.sheet === "filters" || S.bp === "mobile") render();
  else paintPage();
}
function toggleQuick(q) {
  S.filters.quick = S.filters.quick === q ? null : q;
  afterFilterChange();
}
function togglePriority(p) {
  S.filters.priority = S.filters.priority === p ? null : p;
  afterFilterChange();
}
function toggleAssignee(k) {
  if (k === "anyone") S.filters.assignee = null;
  else S.filters.assignee = S.filters.assignee === k ? null : k;
  afterFilterChange();
}
function clearFilters() {
  S.filters = { ...defaultFilters(), scope: S.route.name === "my" ? "mine" : "all" };
  afterFilterChange();
}
function setScope(v) {
  S.filters.scope = v;
  if (v === "all" && S.route.name === "my") { go("board"); return; }
  if (v === "mine" && S.route.name === "board") { S.route = { name: "my", id: null }; }
  else if (v === "all" && S.route.name === "my") { S.route = { name: "board", id: null }; }
  afterFilterChange();
}

/* ---------- Create task ---------- */
function openNewTask(status = "todo") {
  S.form = { for: "new-task", title: "", desc: "", status: status || "todo", priority: "medium", assignee: "", due: "", error: null };
  S.menu = null; S.dialog = null; S.sheet = null;
  if (S.bp === "mobile") S.sheet = "quickadd"; else S.dialog = { type: "new-task" };
  render(true);
}
function createTaskFromForm() {
  const f = S.form || {};
  const title = (f.title || "").trim();
  if (!title || title.length > 120) { f.error = "title"; render(true); return; }
  const id = "T-" + String(S.taskSeq++).padStart(3, "0");
  const task = { id, title, desc: (f.desc || "").trim(), status: f.status || "todo", priority: f.priority || "medium", assignee: f.assignee || null, due: f.due || null, createdBy: S.user, updated: "Just now" };
  S.tasks.push(task);
  const who = S.user, whoName = memberName(who);
  const entries = [{ ic: "plus", tone: "green", kind: "created", who, whoName, when: NOW }];
  if (task.assignee) entries.unshift({ ic: "user", tone: "accent", kind: "assigned", who, whoName, data: { to: task.assignee }, when: NOW });
  if (task.due) entries.unshift({ ic: "calendar", tone: "", kind: "due", who, whoName, data: { d: task.due }, when: NOW });
  if (task.priority !== "medium") entries.unshift({ ic: "flag", tone: "", kind: "priority", who, whoName, data: { p: task.priority }, when: NOW });
  S.activity[id] = entries;
  S.form = null; S.dialog = null; S.sheet = null;
  S.filters.quick = null; S.filters.priority = null; S.filters.assignee = null; S.filters.search = ""; S.mSearch = false;
  toast(L("toast.created", { id }));
  render();
}

/* ---------- Task drawer ---------- */
function openTask(id) {
  if (!S.tasks.some((x) => x.id === id)) return;
  if (S.route.name === "list") S.base = "list";
  else if (S.route.name !== "task") S.base = "board";
  S.dialog = null; S.menu = null; S.sheet = null;
  go("task", id);
}
function closeTask() {
  const base = S.base || "board";
  S.draft = null;
  go(base);
}
function saveDraft() {
  const d = S.draft;
  if (!d) return;
  const task = S.tasks.find((x) => x.id === d.id);
  if (!task) { closeTask(); return; }
  const title = (d.title || "").trim();
  if (!title || title.length > 120) { d.error = "title"; render(true); return; }
  const push = (ic, tone, kind, data) => {
    S.activity[task.id] = [{ ic, tone, kind, who: S.user, whoName: memberName(S.user), data, when: NOW }, ...(S.activity[task.id] || [])];
  };
  if (title !== task.title) { task.title = title; push("pencil", "", "renamed"); }
  if ((d.desc || "").trim() !== (task.desc || "")) { task.desc = (d.desc || "").trim(); push("pencil", "", "described"); }
  if (d.status !== task.status) { push("columns", "blue", "moved", { from: task.status, to: d.status }); task.status = d.status; }
  if (d.priority !== task.priority) { push("flag", "", "priority", { p: d.priority }); task.priority = d.priority; }
  const nextAssignee = d.assignee || null;
  if (nextAssignee !== (task.assignee || null)) {
    if (nextAssignee) push("user", "accent", "assigned", { to: nextAssignee }); else push("user", "", "unassigned");
    task.assignee = nextAssignee;
  }
  const nextDue = d.due || null;
  if (nextDue !== (task.due || null)) { push("calendar", "", "due", { d: nextDue }); task.due = nextDue; }
  task.updated = "Just now";
  S.draft = null;
  toast(L("toast.saved", { id: task.id }));
  go(S.base || "board");
}

/* ---------- Trash ---------- */
function askTrash(id) {
  const task = S.tasks.find((x) => x.id === id);
  if (!task) return;
  S.dialog = { type: "confirm-trash", id, title: task.title };
  render();
}
function confirmTrash() {
  const d = S.dialog;
  S.dialog = null;
  if (!d || d.type !== "confirm-trash") { render(); return; }
  const idx = S.tasks.findIndex((x) => x.id === d.id);
  if (idx < 0) { render(); return; }
  const [task] = S.tasks.splice(idx, 1);
  const prev = (S.activity[task.id] || []).slice();
  const deletedLog = [{ ic: "trash", tone: "", kind: "trashed", who: S.user, whoName: memberName(S.user), when: NOW }, ...prev];
  S.trash.unshift({
    id: task.id, title: task.title, deletedBy: S.user,
    when: { en: "Just now", id: "Baru saja" },
    date: { en: `Tue, 22 Dec · 09:41`, id: `Sel, 22 Des · 09.41` },
    snapshot: { ...task }, activity: deletedLog
  });
  S.activity[task.id] = deletedLog;
  S.draft = null;
  toast(L("toast.trashed", { id: task.id }));
  go(S.base || "board");
}
function restoreTrash(id) {
  const i = S.trash.findIndex((x) => x.id === id);
  if (i < 0) return;
  const [it] = S.trash.splice(i, 1);
  const snap = it.snapshot || { id: it.id, title: it.title, desc: "", status: "todo", priority: "medium", assignee: null, due: null, createdBy: it.deletedBy, updated: "Just now" };
  const task = { ...snap, assignee: snap.assignee && members[snap.assignee] ? snap.assignee : null };
  S.tasks.push(task);
  const prev = it.activity || S.activity[it.id] || [];
  S.activity[it.id] = [{ ic: "rotate-ccw", tone: "accent", kind: "restored", who: S.user, whoName: memberName(S.user), when: NOW }, ...prev];
  S.logLimit[it.id] = 3;
  toast(L("toast.restored", { id: it.id }));
  render();
}
function askDelete(id) {
  const it = S.trash.find((x) => x.id === id);
  if (!it) return;
  S.dialog = { type: "confirm-delete", id, title: it.title };
  render();
}
function confirmDelete() {
  const d = S.dialog;
  S.dialog = null;
  if (!d) { render(); return; }
  const i = S.trash.findIndex((x) => x.id === d.id);
  if (i >= 0) { S.trash.splice(i, 1); delete S.activity[d.id]; }
  toast(L("toast.deleted", { id: d.id }));
  render();
}

/* ---------- Invites & members ---------- */
function openInvite() {
  S.form = { for: "invite", email: "", error: null };
  if (S.bp === "mobile") S.sheet = "invite"; else S.dialog = { type: "invite" };
  render(true);
}
function sendInvite() {
  const f = S.form || {};
  const email = (f.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { f.error = "invalid"; render(true); return; }
  if (S.memberKeys.some((k) => members[k].email.toLowerCase() === email)) { f.error = "member"; render(true); return; }
  if (S.invites.some((i) => i.email.toLowerCase() === email)) { f.error = "pending"; render(true); return; }
  S.invites.push({ email, invitedBy: S.user, sent: { en: "Just now", id: "Baru saja" }, expires: { en: fmtLong(addDays(TODAY, 7), "en"), id: fmtLong(addDays(TODAY, 7), "id") } });
  S.form = null; S.dialog = null; S.sheet = null;
  toast(L("toast.invited", { email }));
  render();
}
function resendInvite(email) {
  toast(L("toast.resent", { email }));
}
function revokeInvite(email) {
  S.invites = S.invites.filter((i) => i.email !== email);
  S.menu = null; S.sheet = null;
  toast(L("toast.revoked", { email }));
  render();
}
function askRemove(key) {
  S.menu = null; S.sheet = null;
  S.dialog = { type: "confirm-remove", key };
  render();
}
function removeMember(key) {
  const d = S.dialog;
  S.dialog = null;
  const name = memberName(key);
  const i = S.memberKeys.indexOf(key);
  if (i < 0) { render(); return; }
  S.memberKeys.splice(i, 1);
  S.removedNames[key] = name;
  S.tasks.forEach((task) => {
    if (task.assignee === key) {
      task.assignee = null;
      S.activity[task.id] = [{ ic: "user", tone: "", kind: "autoUnassigned", whoName: name, when: NOW }, ...(S.activity[task.id] || [])];
    }
  });
  delete members[key];
  toast(L("toast.removed", { name, ws: S.ws }));
  render();
}

/* ---------- Settings ---------- */
function saveWsName() {
  const f = settingsForm();
  const name = (f.wsName || "").trim();
  if (!name || name.length > 80) { f.errWs = true; render(true); return; }
  f.errWs = false;
  if (name !== S.ws) { S.ws = name; toast(L("toast.renamed", { name })); }
  f.wsName = name;
  render();
}
function saveProfile() {
  const f = settingsForm();
  const name = (f.displayName || "").trim();
  if (!name || name.length > 80) { f.errName = true; render(true); return; }
  f.errName = false;
  const m = members[S.user];
  m.name = name; m.initials = initialsOf(name);
  f.displayName = name;
  toast(L("toast.profile"));
  render();
}
function copyLink(taskId) {
  try { navigator.clipboard?.writeText(location.origin + location.pathname + "#/task/" + taskId); } catch { /* noop */ }
  toast(L("toast.copied"));
}

/* ==========================================================================
   13. Event wiring
   ========================================================================== */
function setPath(path, val) {
  const [root, key] = path.split(".");
  if (root === "draft" && S.draft) S.draft[key] = val;
  else if (root === "form" && S.form) S.form[key] = val;
  else if (root === "filters") S.filters[key] = val;
}
function autoGrow(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.max(el.scrollHeight, 30) + "px";
}

document.addEventListener("input", (e) => {
  const el = e.target.closest?.("[data-bind]");
  if (!el) return;
  const path = el.dataset.bind;
  if (path === "filters.search") { S.filters.search = el.value; paintResults(); return; }
  setPath(path, el.value);
  if (el.classList.contains("title-area")) autoGrow(el);
});
document.addEventListener("change", (e) => {
  const el = e.target.closest?.("[data-bind]");
  if (!el) return;
  const path = el.dataset.bind;
  if (path === "filters.search") return;
  setPath(path, el.value);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (S.dialog) { S.dialog = null; render(); }
    else if (S.sheet) { S.sheet = null; render(); }
    else if (S.menu) { S.menu = null; render(); }
    else if (S.dockOpen) { S.dockOpen = false; renderDock(); }
    else if (S.route?.name === "task") closeTask();
    return;
  }
  if (e.key === "Enter" || e.key === " ") {
    const card = e.target.closest?.("[data-task][role='button']");
    if (card && e.target === card) { e.preventDefault(); openTask(card.dataset.task); return; }
    const link = e.target.closest?.("[data-act][role='button']");
    if (link && e.target === link) { e.preventDefault(); link.click(); return; }
  }
  if (e.key === "Enter" && e.target.matches?.("input[data-enter]")) {
    e.preventDefault();
    const what = e.target.dataset.enter;
    if (what === "sign-in") doSignIn();
    else if (what === "sign-up") doSignUp();
    else if (what === "onb") createWorkspace();
    else if (what === "task") createTaskFromForm();
    else if (what === "invite") sendInvite();
    else if (what === "save-ws") saveWsName();
    else if (what === "save-profile") saveProfile();
  }
});

document.addEventListener("click", (e) => {
  const tgt = e.target;
  if (!tgt || !tgt.closest) return;

  const card = tgt.closest("[data-task]");
  if (card && !tgt.closest("[data-act]")) { openTask(card.dataset.task); return; }

  const nav = tgt.closest("a[data-nav]");
  if (nav) {
    const k = nav.dataset.nav;
    S.dialog = null; S.menu = null; S.sheet = null; S.draft = null;
    if (k === "board") { S.filters = defaultFilters(); S.base = "board"; }
    else if (k === "my") { S.filters = { ...defaultFilters(), scope: "mine" }; S.base = "board"; }
    else if (k === "list") { S.filters = defaultFilters(); S.base = "list"; }
    else if (k === "settings") { S.form = null; }
    if (location.hash === nav.getAttribute("href")) { e.preventDefault(); onRoute(); }
    return;
  }

  const el = tgt.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act;
  switch (a) {
    case "set-lang": setLang(el.dataset.lang); break;
    case "toggle-lang": setLang(S.lang === "en" ? "id" : "en"); break;
    case "sign-in": doSignIn(); break;
    case "sign-up": doSignUp(); break;
    case "to-signup": {
      const email = S.form?.email || (S.inviteFlow && currentInvite() ? currentInvite().email : "");
      S.form = { for: "sign-up", name: "", email, password: "", error: null };
      go("sign-up"); break;
    }
    case "to-signin": {
      const email = S.form?.email || "";
      S.form = { for: "sign-in", email, password: "" };
      go("sign-in"); break;
    }
    case "verified-email": verifiedEmail(); break;
    case "resend-email": toast(L("checkEmail.resent", { email: S.pendingAuth?.email || "" })); break;
    case "other-email": go("sign-up"); break;
    case "create-workspace": createWorkspace(); break;
    case "invite-signin": {
      const inv = currentInvite();
      S.inviteFlow = true; S.form = { for: "sign-in", email: inv ? inv.email : "", password: "" };
      go("sign-in"); break;
    }
    case "invite-signup": {
      const inv = currentInvite();
      S.inviteFlow = true; S.form = { for: "sign-up", name: "", email: inv ? inv.email : "", password: "", error: null };
      go("sign-up"); break;
    }
    case "join-invite": joinInvite(); break;
    case "decline-invite": declineInvite(); break;
    case "switch-account": switchAccount(); break;
    case "back-signin": backSignIn(); break;
    case "go": {
      const to = el.dataset.to;
      if (to === "settings") S.form = null;
      if (["board", "members", "trash", "settings", "my", "list"].includes(to)) { S.filters = to === "my" ? { ...defaultFilters(), scope: "mine" } : defaultFilters(); }
      go(to); break;
    }
    case "sign-out": signOut(); break;

    case "toggle-quick": toggleQuick(el.dataset.q); break;
    case "toggle-priority": togglePriority(el.dataset.p); break;
    case "toggle-assignee": toggleAssignee(el.dataset.k); break;
    case "set-scope": setScope(el.dataset.v); break;
    case "open-filters": S.menu = { type: "filters" }; render(); break;
    case "close-menu": S.menu = null; render(); break;
    case "clear-filters": clearFilters(); break;
    case "clear-search": S.filters.search = ""; S.mSearch = false; render(); break;
    case "m-tab": {
      const v = el.dataset.v;
      if (v === "all") { S.filters.scope = "all"; S.filters.quick = null; }
      else if (v === "mine") { S.filters.scope = "mine"; S.filters.quick = null; }
      else if (v === "overdue") { S.filters.scope = "all"; S.filters.quick = S.filters.quick === "overdue" ? null : "overdue"; }
      if (S.route.name === "my" && v !== "mine") { S.route = { name: "board", id: null }; }
      render(); break;
    }
    case "m-search": S.mSearch = !S.mSearch; if (!S.mSearch) S.filters.search = ""; render(true); break;

    case "new-task": openNewTask(el.dataset.status || "todo"); break;
    case "create-task": createTaskFromForm(); break;
    case "open-invite": openInvite(); break;
    case "send-invite": sendInvite(); break;
    case "resend-invite": resendInvite(el.dataset.email); break;
    case "revoke-invite": revokeInvite(el.dataset.email); break;
    case "member-menu": {
      const r = el.getBoundingClientRect();
      S.menu = { type: "member", key: el.dataset.key, top: r.bottom + 6, right: Math.max(window.innerWidth - r.right, 8) };
      render(); break;
    }
    case "m-member-menu": S.sheet = "member-menu"; S.sheetKey = el.dataset.key; render(); break;
    case "ask-remove": askRemove(el.dataset.key); break;
    case "do-remove": removeMember(S.dialog?.key); break;

    case "open-sheet": {
      const which = el.dataset.sheet;
      if (which === "invite") { openInvite(); break; }
      S.sheet = which; render(); break;
    }
    case "close-sheet": S.sheet = null; S.sheetKey = null; render(); break;
    case "close-dialog": S.dialog = null; render(); break;
    case "close-task": closeTask(); break;

    case "ask-trash": askTrash(el.dataset.id); break;
    case "do-trash": confirmTrash(); break;
    case "ask-delete": askDelete(el.dataset.id); break;
    case "do-delete": confirmDelete(); break;
    case "restore": restoreTrash(el.dataset.id); break;

    case "save-draft": saveDraft(); break;
    case "show-older": { const id = el.dataset.id; S.logLimit[id] = (S.logLimit[id] ?? 3) + 5; render(); break; }
    case "copy-link": copyLink(el.dataset.id); break;

    case "save-ws": saveWsName(); break;
    case "save-profile": saveProfile(); break;
    case "install": toast(L("set.installed"), "info"); break;

    case "dock-toggle": S.dockOpen = !S.dockOpen; renderDock(); break;
    case "dock-close": S.dockOpen = false; renderDock(); break;
    case "dock-persona": setPersona(el.dataset.key); break;
    case "dock-jump": dockJump(el.dataset.to); break;
    case "dock-reset": resetDemo(); break;
    default: break;
  }
});

let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const bp = bpNow();
    const wasDesktopLike = S.bp !== "mobile";
    S.bp = bp;
    document.body.dataset.bp = S.bp;
    if (bp !== "mobile" && wasDesktopLike && S.sheet && S.sheet !== "member-menu") { S.sheet = null; }
    if (bp === "desktop" && S.bp !== "desktop") { /* noop */ }
    render();
  }, 140);
});

window.addEventListener("hashchange", onRoute);

/* ==========================================================================
   14. Boot
   ========================================================================== */
S = freshState();
S.route = { name: "sign-in", id: null };
document.documentElement.lang = S.lang;
document.body.dataset.bp = S.bp;
if (!location.hash || location.hash === "#" || location.hash === "#/") location.replace("#/sign-in");
onRoute();
