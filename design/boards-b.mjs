// Taskflow design kit — Foundations boards F-03 (typography) and F-04 (space, icons, accessibility).
import { icon, logo } from "./ui.mjs";
import { sec, sheet, pair, tyRow } from "./board-kit.mjs";

/* ==========================================================================
   F-03 · Typography
   ========================================================================== */
function f03() {
  const families = [
    {
      cls: "",
      style: "font-family:var(--font-display);font-weight:600;letter-spacing:-0.03em",
      glyph: `Aa <em style="font-weight:500">Aa</em>`,
      name: "Fraunces",
      role: "Display · the headline voice",
      desc: "Variable serif with optical sizing. Page titles, dialog titles, task titles in the drawer, auth display. Italic is a single accent, never a paragraph style.",
      weights: "500 · 600 · SOFT 0 · WONK 1"
    },
    {
      cls: "",
      style: "font-family:var(--font-sans);font-weight:600;letter-spacing:-0.03em",
      glyph: `Aa <span style="font-weight:400">Aa</span>`,
      name: "Geist",
      role: "Sans · the working voice",
      desc: "Every control, task card title, body paragraph, label, helper and table cell. Tight tracking on headings only; body copy stays neutral.",
      weights: "300 – 800 variable"
    },
    {
      cls: "dark",
      style: "font-family:var(--font-mono);font-weight:500;letter-spacing:-0.02em",
      glyph: `Aa <span style="font-weight:400">01</span>`,
      name: "Geist Mono",
      role: "Mono · the margin notes",
      desc: "Kickers, task IDs, counts, dates in chips, table headers, timestamps and activity meta. Uppercase only at kicker sizes.",
      weights: "400 · 500 · 600 · 700"
    }
  ];

  const body = `
  ${sec(
    "01",
    "Three voices",
    "One serif for the page, one sans for the work, one mono for the notes in the margin. Never mix roles.",
    `<div class="bd-grid c3 g20">
      ${families
        .map(
          (f) => `<div class="ty-fam ${f.cls}">
        <div class="nm">${f.name}</div>
        <div class="role">${f.role}</div>
        <div class="glyph" style="${f.style}">${f.glyph}</div>
        <div class="weights"><span>${f.weights}</span></div>
        <div class="desc">${f.desc}</div>
      </div>`
        )
        .join("")}
    </div>`
  )}

  ${sec(
    "02",
    "Display scale — Fraunces",
    "Optical sizing on. Titles use sentence case; italics are reserved for one phrase per screen.",
    `<div class="bd-card plain" style="padding:6px 26px">
      ${tyRow("t-hero", "64 / 64 · 0.95 · -2.8%", "Clear work, calm desks.", "Hero", "Auth brand panel and cover only. One per screen, with one italic phrase.", "letter-spacing:-0.03em")}
      ${tyRow("t-d1", "48 / 52 · -2.4%", "Calm desks, clear work.", "Statements", "Marketing-style statements and success moments.")}
      ${tyRow("t-d2", "40 / 44 · -2%", "Sign in to your desk.", "Auth headings", "Sign-in and sign-up cards.")}
      ${tyRow("t-d3", "32 / 34 · -1.8%", "Review homepage wireframes", "Dialog & onboarding titles", "Task titles on mobile, dialog titles, workspace setup.")}
      ${tyRow("t-d4", "26 / 31", "Invite a teammate", "Panel titles", "Quick add, role cards in settings, dialog titles.")}
      ${tyRow("t-d5", "21 / 27", "Workspace settings", "Small section titles", "Settings headers and grouped summaries.")}
      ${tyRow("t-d6", "18 / 24", "Pending invitations", "Compact headings", "Rare — compact card headings and empty column titles.")}
    </div>`
  )}

  ${sec(
    "03",
    "Text scale — Geist",
    "Sentence case everywhere. Medium (500) for task titles, semibold (600) for interface headings, 400 for reading copy.",
    `<div class="bd-card plain" style="padding:6px 26px">
      ${tyRow("h1", "20 / 26 · 600 · -1.2%", `<span class="h1">Board · Members · Settings</span>`, "Section heading", "Rarely used — page titles are Fraunces.")}
      ${tyRow("h2", "16 / 22 · 600", `<span class="h2">Pending invitations</span>`, "Card heading", "Panel and card titles in the interface.")}
      ${tyRow("h3", "14 / 20 · 600", `<span class="h3">Workspace name</span>`, "Sub-heading", "Field group titles, compact list headings.")}
      ${tyRow("body-l", "16 / 26 · 400 · ink-600", `<span style="font-size:16px;line-height:26px;color:var(--ink-600)">Check the new hero, pricing table, and contact flow against Raka's notes from Thursday.</span>`, "Lede copy", "Auth ledes, empty-state bodies, task descriptions.")}
      ${tyRow("body", "15 / 24 · 400 · ink-600", `<span style="font-size:15px;line-height:24px;color:var(--ink-600)">Capture how Studio North sounds in three contexts: client emails, proposals, and social captions.</span>`, "Reading copy", "Descriptions, dialog bodies, long-form help.")}
      ${tyRow("ui", "14 / 20 · 400–600", `<span style="font-size:14px;line-height:20px"><b style="font-weight:600">Save changes</b> <span style="color:var(--ink-600)">· Assigned to me</span> <span style="color:var(--ink-500)">· 5 members</span></span>`, "Interface default", "Buttons, inputs, selects, nav items, labels.")}
      ${tyRow("small", "13 / 18 · 400–600", `<span style="font-size:13px;line-height:18px;color:var(--ink-600)">Only the owner or creator can change the assignee.</span>`, "Supporting text", "Helpers, activity log, table secondary rows.")}
      ${tyRow("caption", "12 / 16 · 500", `<span style="font-size:12px;line-height:16px;font-weight:500;color:var(--ink-600)">Tue, 22 Dec · 5 members · 8 tasks</span>`, "Dense meta", "Chips, due dates, helper notes beneath fields.")}
    </div>`
  )}

  ${sec(
    "04",
    "Margin notes — Geist Mono",
    "Uppercase, tracked-out mono is reserved for kickers. IDs, counts and dates stay in their natural case.",
    `<div class="bd-card plain" style="padding:6px 26px">
      ${tyRow("kicker", "11 / 16 · 500 · +9% · UPPER", `<span class="kicker" style="color:var(--ink-500)">Studio North · Tuesday, 22 December</span>`, "Eyebrow / kicker", "Above page titles, on dialog icons, inside the sidebar.")}
      ${tyRow("mono-m", "12 / 16 · 500 · +2%", `<span class="mono-m" style="color:var(--ink-700)">T-014 · TUE, 22 DEC · 09:14</span>`, "Identifiers & timestamps", "Task IDs, activity timestamps, dates in tables.")}
      ${tyRow("mono-s", "11 / 16 · 500 · +4%", `<span class="mono-s" style="color:var(--ink-600)">5 members · 8 tasks · 1 pending</span>`, "Sidebar & chips", "Workspace meta, chip counts, filter labels.")}
      ${tyRow("mono-xs", "10 / 14 · 500 · +6% · UPPER", `<span class="mono-xs" style="color:var(--ink-500)">Newest first · Owner only · T-011</span>`, "Micro labels", "Card IDs, table headers, section meta, badges.")}
    </div>`
  )}

  ${sec(
    "05",
    "Rules of voice",
    "Plain, specific, quietly confident. The interface never jokes about someone's work.",
    `<div class="bd-grid c4 g20">
      ${[
        ["Serif carries the page", "Fraunces only at 18px and above. Page titles, dialog titles, task title in the drawer, auth display, empty-state statements. Never in buttons, labels, badges or tables."],
        ["Italic is a spice", "At most one italic phrase per screen, in persimmon-400 on dark or persimmon-600 on paper. The auth hero, the cover, and a single empty-state line — nothing else."],
        ["Mono is a margin note", "Kickers and micro labels are uppercase with +0.06–0.09em tracking. IDs never translate. Counts stay numerals so columns align."],
        ["Numbers are concrete", "Dates read “Tue, 22 Dec 2026” (EN) or “Sel, 22 Des 2026” (ID). Relative time only for recency: “2h ago”, “Yesterday”. Overdue uses days: “Overdue · 3d”."]
      ]
        .map(
          ([t, d], i) => `<div class="bd-card" style="min-height:172px">
        <div class="kicker" style="color:var(--persimmon-700)">Rule 0${i + 1}</div>
        <div class="display t-d6" style="margin-top:8px">${t}</div>
        <p class="bd-p" style="margin-top:8px">${d}</p>
      </div>`
        )
        .join("")}
    </div>
    <div class="bd-split g20" style="margin-top:20px">
      <div class="bd-card">
        <div class="bd-cap">Write like this</div>
        <table class="bd-table" style="margin-top:12px">
          <tr><th style="width:170px">Surface</th><th>English (default)</th><th>Bahasa Indonesia</th></tr>
          <tr><td><b>Empty board</b></td><td>A clear desk. Let's put the first task on it.</td><td>Meja yang bersih. Yuk, taruh tugas pertama di sini.</td></tr>
          <tr><td><b>Destructive confirm</b></td><td>Move this task to Trash? You can restore it at any time.</td><td>Pindahkan tugas ini ke Tempat sampah? Anda dapat memulihkannya kapan saja.</td></tr>
          <tr><td><b>Permission note</b></td><td>Only the owner or creator can change the assignee.</td><td>Hanya pemilik atau pembuat yang dapat mengganti penerima tugas.</td></tr>
          <tr><td><b>Error state</b></td><td>We couldn't load your board. Your tasks are safe.</td><td>Kami tidak dapat memuat papan Anda. Tugas Anda tetap aman.</td></tr>
        </table>
      </div>
      <div class="bd-card" style="background:var(--ink-950);border-color:var(--ink-950);color:var(--paper-50)">
        <div class="bd-cap" style="color:var(--ink-400)">Never use</div>
        <div class="bd-stack" style="margin-top:12px;gap:9px">
          ${["Oops! Something went wrong 😅", "Supercharge your workflow with AI magic ✨", "Are you sure you want to do this?", "Task deleted successfully!!", "Utilise the synchronisation functionality"].map((s) => `<div class="bd-row" style="gap:9px"><span style="width:20px;height:20px;border-radius:999px;background:rgba(212,72,59,.28);color:#ffc0b8;display:grid;place-items:center;flex:none">${icon("x", 11, 2.6)}</span><span style="font-size:13.5px;line-height:20px;color:var(--ink-300);text-decoration:line-through;text-decoration-color:rgba(255,192,184,.5)">${s}</span></div>`).join("")}
        </div>
        <p style="margin:16px 0 0;font-size:13px;line-height:20px;color:var(--ink-300)">No exclamation marks, no emoji as icons, no slang, no filler verbs. Say what happened and what to do next.</p>
      </div>
    </div>`
  )}
  `;
  return sheet({
    id: "F-03",
    slug: "f03-typography",
    title: "F-03 · Typography",
    group: "foundation",
    kicker: "00 — Cover & Foundations · Typography",
    heading: `Fraunces sets the page. Geist does <em>the work.</em>`,
    lede: "Three typefaces with strict jobs: a variable serif for editorial titles, a neutral sans for every control and task, and a mono for the margin notes. Scales below are exact px values used in the HTML kit and Figma frames.",
    body
  });
}

/* ==========================================================================
   F-04 · Space, shape, icons & accessibility
   ========================================================================== */
function f04() {
  const spaces = [
    [4, "space-1"], [8, "space-2"], [12, "space-3"], [16, "space-4"], [20, "space-5"], [24, "space-6"],
    [32, "space-8"], [40, "space-10"], [48, "space-12"], [64, "space-16"], [80, "space-20"]
  ];
  const radii = [
    ["6", "sm", "badges, ticks, kbd"], ["10", "md", "inputs, buttons"], ["14", "lg", "cards, drawer, toast"], ["20", "xl", "dialogs, auth card"], ["999", "full", "avatars, pills, FAB"]
  ];
  const ic = [
    "plus", "x", "search", "chevron-down", "chevron-right", "arrow-right", "arrow-left", "check",
    "check-circle", "trash", "rotate-ccw", "users", "user", "sliders", "columns", "list",
    "calendar", "clock", "alert-triangle", "alert-circle", "info", "mail", "lock", "eye",
    "more-horizontal", "more-vertical", "flag", "filter", "globe", "log-out", "refresh", "menu",
    "grip", "pencil", "inbox", "send", "link", "copy", "folder", "key",
    "shield", "monitor", "smartphone", "tablet", "panel-left", "arrow-up-down", "corner-down-left", "arrow-up-right"
  ];
  const pairs = [
    { chip: `<span style="color:var(--ink-900)">Aa</span>`, bg: "#f5f1e8", hex: "ink-900 #1B1A17 on paper-100 #F5F1E8", ratio: "15.44:1", title: "Primary text on canvas" },
    { chip: `<span style="color:var(--ink-600)">Aa</span>`, bg: "#f5f1e8", hex: "ink-600 #4A453C on paper-100 #F5F1E8", ratio: "8.44:1", title: "Secondary copy on canvas" },
    { chip: `<span style="color:var(--ink-500)">Aa</span>`, bg: "#f5f1e8", hex: "ink-500 #6A6357 on paper-100 #F5F1E8", ratio: "5.27:1", title: "Kickers, meta on canvas" },
    { chip: `<span style="color:var(--ink-500)">Aa</span>`, bg: "#ffffff", hex: "ink-500 #6A6357 on white #FFFFFF", ratio: "5.94:1", title: "Placeholders, muted text in fields" },
    { chip: `<span style="color:var(--ink-300)">Aa</span>`, bg: "#151310", hex: "ink-300 #B4AC9E on ink-950 #151310", ratio: "8.24:1", title: "Secondary text on the sidebar" },
    { chip: `<span style="color:var(--ink-400)">Aa</span>`, bg: "#151310", hex: "ink-400 #8A8377 on ink-950 #151310", ratio: "4.94:1", title: "Muted labels on dark" },
    { chip: `<span style="color:var(--paper-50)">Aa</span>`, bg: "#151310", hex: "paper-50 #FAF7F1 on ink-950 #151310", ratio: "17.34:1", title: "Sidebar & cover text" },
    { chip: `<span style="color:#fff;font-size:11px;font-weight:600">Save</span>`, bg: "#c7441d", hex: "#FFFFFF on persimmon-600 #C7441D", ratio: "4.91:1", title: "Primary action label" },
    { chip: `<span style="color:var(--persimmon-700);font-size:11px;font-weight:600">Kicker</span>`, bg: "#f5f1e8", hex: "persimmon-700 #A53816 on paper-100 #F5F1E8", ratio: "5.86:1", title: "Accent text on paper" },
    { chip: `<span style="color:var(--persimmon-400);font-size:11px;font-weight:600">Kicker</span>`, bg: "#151310", hex: "persimmon-400 #EE7A54 on ink-950 #151310", ratio: "6.66:1", title: "Accent text on dark panels" },
    { chip: `<span style="color:var(--ink-600);font-size:11px;font-weight:600">To do</span>`, bg: "#e9e2d5", hex: "ink-600 #4A453C on paper-200 #E9E2D5", ratio: "7.39:1", title: "Neutral badges" },
    { chip: `<span style="color:var(--red-700);font-size:11px;font-weight:600">Overdue</span>`, bg: "#fbe3df", hex: "red-700 #942A21 on red-100 #FBE3DF", ratio: "6.57:1", title: "Overdue & high priority" }
  ];
  const bps = [
    { name: "Mobile", icon: "smartphone", px: "< 768px · ref 390×844", nav: 0, rules: ["Bottom nav (72px) replaces the sidebar", "Board becomes a tabbed single column of cards", "FAB opens quick add; task view is full-screen", "Filter & status pickers are bottom sheets", "Tables turn into stacked cards; dialogs become sheets"] },
    { name: "Tablet portrait", icon: "tablet", px: "768 – 1023px · ref 768×1024", nav: 9, rules: ["72px icon rail, labels hidden", "Board keeps fixed 292px columns; horizontal scroll with a visible hint", "Task drawer is 480px wide over a scrim", "Two-column panels collapse to one", "Settings & members drop secondary columns"] },
    { name: "Tablet landscape", icon: "monitor", px: "1024 – 1279px · ref 1024×768", nav: 7, rules: ["Icon rail stays; content padding 24px", "Three fixed columns fit: 290px each, no scroll", "Drawer is 480px, docked right", "Page actions stay on one row"] },
    { name: "Desktop", icon: "monitor", px: "≥ 1280px · ref 1440×900", nav: 17, rules: ["244px sidebar with workspace block and language switch", "Board: three fluid columns, 20px gutter, 32px gutters", "Drawer 560px; dialogs 460–600px centered", "Members table shows email; settings use a 2-column layout"] }
  ];

  const body = `
  ${sec(
    "01",
    "Spacing — 4px base",
    "Generous gutters on the page, tight rhythm inside components. Spacing tokens are named by step, not by pixel value.",
    `<div class="bd-split g20">
      <div class="bd-card">
        ${spaces.map(([v, n]) => `<div class="space-row"><div class="t">${n}</div><div><div class="b" style="width:${(v / 80) * 100}%"></div></div><div class="v">${v}px</div></div>`).join("")}
      </div>
      <div class="bd-stack">
        <div class="bd-card">
          <div class="bd-cap">Radius</div>
          <div class="rad-box" style="margin-top:14px;justify-content:space-between">
            ${radii.map(([r, n, u]) => `<div class="rad-item"><div class="r" style="border-radius:${r}px"></div><div class="l"><b>${r === "999" ? "999" : r + "px"}</b>${n} · ${u}</div></div>`).join("")}
          </div>
        </div>
        <div class="bd-card">
          <div class="bd-cap">Elevation — three shadows and a ring</div>
          <div class="bd-grid c4 g12" style="margin-top:12px">
            <div class="sh-card" style="box-shadow:var(--shadow-card)"><div class="sh-demo" style="box-shadow:none"></div><div class="nm">shadow-card</div><div class="vl">Cards, tables, auth card</div></div>
            <div class="sh-card" style="box-shadow:var(--shadow-raised)"><div class="sh-demo" style="box-shadow:none"></div><div class="nm">shadow-raised</div><div class="vl">Dialogs, toasts, drawer</div></div>
            <div class="sh-card" style="box-shadow:var(--shadow-pop)"><div class="sh-demo" style="box-shadow:none"></div><div class="nm">shadow-pop</div><div class="vl">Popovers, menus</div></div>
            <div class="sh-card"><div class="ring-demo">Focus ring</div><div class="nm">focus-ring</div><div class="vl">0 0 0 3px cobalt/28%</div></div>
          </div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "02",
    "Iconography",
    "48 icons drawn for Taskflow on a 24px grid: 1.75px stroke, round caps and joins, currentColor. Lucide-compatible names so code can import the same shapes.",
    `<div class="bd-split wide-left g20">
      <div class="bd-card" style="padding:16px">
        <div class="ic-grid">
          ${ic.map((n) => `<div class="ic-cell">${icon(n, 20, 1.75)}<span>${n}</span></div>`).join("")}
        </div>
      </div>
      <div class="bd-stack">
        <div class="bd-card">
          <div class="bd-cap">Sizes &amp; usage</div>
          <div class="bd-stack" style="margin-top:12px;gap:10px">
            <div class="bd-row"><span class="bd-cap" style="width:92px">16px · inline</span><span class="bd-row" style="gap:8px;color:var(--ink-700)">${icon("calendar", 16, 1.9)}${icon("mail", 16, 1.9)}${icon("lock", 16, 1.9)}${icon("chevron-down", 16, 2)}</span></div>
            <div class="bd-row"><span class="bd-cap" style="width:92px">18px · default</span><span class="bd-row" style="gap:8px;color:var(--ink-700)">${icon("plus", 18, 2)}${icon("search", 18, 2)}${icon("trash", 18, 1.8)}${icon("sliders", 18, 1.8)}</span></div>
            <div class="bd-row"><span class="bd-cap" style="width:92px">20–24px · nav</span><span class="bd-row" style="gap:8px;color:var(--ink-700)">${icon("columns", 20, 1.8)}${icon("users", 20, 1.8)}${icon("alert-triangle", 24, 1.7)}</span></div>
          </div>
        </div>
        <div class="bd-card">
          <div class="bd-cap">Rules</div>
          <ul class="bd-p" style="margin:10px 0 0;padding-left:18px;line-height:24px">
            <li>Never use emoji as an icon. Logos and avatars are the only custom graphics.</li>
            <li>Icons always sit beside a text label in navigation and buttons — except icon-only actions, which need an accessible name.</li>
            <li>Status is shown by a dot plus text; priority by three bars plus text; overdue by a left card edge, a badge and a label.</li>
            <li>Stroke 1.75px at 18px, 2px at 16px or smaller so tiny glyphs keep their weight.</li>
          </ul>
        </div>
        <div class="bd-card dark" style="display:flex;align-items:center;gap:16px">
          ${logo("", { href: "#" })}
          <div style="font-size:12px;line-height:18px;color:var(--ink-300);border-left:1px solid rgba(250,247,241,.16);padding-left:16px">The mark: a persimmon tile with a Fraunces “T”. Clear space equals the tile's corner radius.</div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "03",
    "Accessibility — tested pairs",
    "WCAG 2.x contrast computed from token hex codes. Body text needs 4.5:1, large text and UI edges need 3:1. Nothing in the product relies on colour alone.",
    `<div class="bd-grid c2 g12">
      ${pairs.map((p) => pair({ chipHtml: `<span style="font-family:var(--font-display);font-size:17px;font-weight:600;line-height:1">${p.chip}</span>`, hexText: p.hex, ratio: p.ratio, title: p.title })).join("")}
    </div>
    <div class="bd-grid c4 g12" style="margin-top:14px">
      <div class="bd-card" style="padding:13px 14px"><div class="bd-row" style="gap:8px"><span class="chk">${icon("check", 11, 3)}</span><span class="bd-h3">Focus visible</span></div><p class="bd-p" style="margin-top:5px">2px cobalt-500 border + 3px 28% ring on every input, button and menu item.</p></div>
      <div class="bd-card" style="padding:13px 14px"><div class="bd-row" style="gap:8px"><span class="chk">${icon("check", 11, 3)}</span><span class="bd-h3">Touch targets</span></div><p class="bd-p" style="margin-top:5px">44×44px minimum on mobile; 40px controls on desktop; 32px only for dense secondary actions.</p></div>
      <div class="bd-card" style="padding:13px 14px"><div class="bd-row" style="gap:8px"><span class="chk">${icon("check", 11, 3)}</span><span class="bd-h3">Not colour-only</span></div><p class="bd-p" style="margin-top:5px">Status pills carry text, priority carries bars + text, overdue adds a badge + left edge.</p></div>
      <div class="bd-card" style="padding:13px 14px"><div class="bd-row" style="gap:8px"><span class="chk">${icon("check", 11, 3)}</span><span class="bd-h3">Motion</span></div><p class="bd-p" style="margin-top:5px">120–280ms ease-out, never bouncing. Respect <code class="code">prefers-reduced-motion</code>.</p></div>
    </div>
    <p class="bd-p" style="margin-top:10px">Non-text pairs (≥ 3:1): persimmon-500 on white 3.73:1 for the mark, dots, FAB glyph and selected card edge. ink-400 is kept for large decorative marks only — labels and placeholders use ink-500 or darker.</p>`
  )}

  ${sec(
    "04",
    "Breakpoints &amp; responsive rules",
    "Fixed artboards were designed at 390×844, 768×1024, 1024×768 and 1440×900. Tablet portrait and landscape are both covered.",
    `<div class="bd-grid c4 g16">
      ${bps
        .map(
          (b) => `<div class="bp-card">
        <div class="top"><span class="nm">${icon(b.icon, 16, 1.9)}${b.name}</span><span class="px">${b.px}</span></div>
        <div class="bp-vis">${b.nav ? `<span class="nav" style="width:${b.nav}%"></span>` : ""}<div class="body"><i></i><i></i><i></i></div></div>
        <ul>${b.rules.map((r) => `<li>${r}</li>`).join("")}</ul>
      </div>`
        )
        .join("")}
    </div>`
  )}

  ${sec(
    "05",
    "Layout constants",
    "Fixed numbers used across frames. They live once in tokens and are reused by the kit and by implementation.",
    `<div class="bd-grid c4 g16">
      ${[
        ["Sidebar", "244px", "Desktop ≥ 1280px. Rail: 72px below 1280px. Bottom nav: 72px below 768px."],
        ["Task drawer", "560px", "480px on tablet. Full-screen view below 768px with a sticky action bar."],
        ["Dialog", "460px", "600px for the create-task dialog. Centered over ink-950/62% scrim."],
        ["Page gutters", "32px", "24px on tablet, 16px on mobile. Max reading width 640px, board gutters 20px (16px tablet)."],
        ["Board column", "fluid / 292px", "Three fluid columns on desktop; fixed 292px columns with horizontal scroll on tablet."],
        ["Quick add popover", "404px", "Anchored under the page action; becomes a bottom sheet on mobile."],
        ["FAB", "54px", "Mobile only, 18px from the right edge, 86px from the bottom — above the bottom nav."],
        ["Touch target", "44px", "Minimum tappable height on mobile inputs, chips, list rows and icon buttons."]
      ]
        .map(
          ([k, v, d]) => `<div class="bd-card" style="padding:16px 18px">
        <div class="bd-cap">${k}</div>
        <div class="display t-d5" style="margin-top:6px;font-size:24px;line-height:28px">${v}</div>
        <p class="bd-p" style="margin-top:6px">${d}</p>
      </div>`
        )
        .join("")}
    </div>`
  )}
  `;
  return sheet({
    id: "F-04",
    slug: "f04-layout-accessibility",
    title: "F-04 · Space, icons & accessibility",
    group: "foundation",
    kicker: "00 — Cover & Foundations · Space & access",
    heading: `A 4px rhythm, <em>legible</em> by default.`,
    lede: "Spacing, radius, elevation, a 48-icon set, tested contrast pairs and the four breakpoints every screen is built against. The kit avoids viewport units so each frame captures as a fixed artboard.",
    body
  });
}

export const boardsB = [f03(), f04()];
