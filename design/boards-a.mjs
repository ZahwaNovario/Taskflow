// Taskflow design kit — Foundations boards F-01 (cover) and F-02 (color & surfaces).
import { taskById } from "./data.mjs";
import { esc, icon, badgeStatus, badgePriority, taskCard, logo } from "./ui.mjs";
import { sec, sheet, sw, pair } from "./board-kit.mjs";

/* ==========================================================================
   F-01 · Cover & index
   ========================================================================== */
function f01() {
  const body = `
  <div class="cv-hero">
    <div class="cv-left">
      <div class="kicker" style="color:var(--persimmon-700)">Design language · Stage 1 · 22 Dec 2026</div>
      <h2 class="cv-big">Clear work.<br><em>Calm desks.</em></h2>
      <p class="cv-sub">Taskflow is a shared task board for studios and small teams of two to ten. It reads like a well-set page — warm paper, dark ink, one persimmon accent — and gets out of the way of the work.</p>
      <div class="cv-facts">
        <div class="cv-fact"><div class="k">Sample workspace</div><div class="v">Studio North</div></div>
        <div class="cv-fact"><div class="k">Team &amp; work</div><div class="v">5 <small>members</small> · 8 <small>tasks</small></div></div>
        <div class="cv-fact"><div class="k">Locales</div><div class="v">EN <small>default</small> + ID</div></div>
        <div class="cv-fact"><div class="k">Screens</div><div class="v">39 <small>26 desktop · 4 tablet · 9 mobile</small></div></div>
      </div>
    </div>
    <div class="cv-right">
      <div class="cv-panel">
        <div class="lines"></div>
        <div class="cv-mark">T</div>
        <div class="cv-word">Taskflow</div>
        <div class="cv-kick">Editorial Desk · Design system v1.0</div>
        <div class="cv-stamp">Taskflow<br>Stage 1<br>22 · 12 · 2026</div>
        <div class="cv-card">
          <span class="tag">On the desk</span>
          ${taskCard(taskById("T-014"), { lang: "en" })}
        </div>
      </div>
    </div>
  </div>

  ${sec(
    "00",
    "How this file is organised",
    "Three pages, top to bottom: rules, parts, then the product. Every frame shares one set of tokens.",
    `<div class="bd-grid c3 g20">
      <div class="bd-card plain">
        <div class="bd-cap" style="color:var(--persimmon-700)">Page 00</div>
        <div class="display t-d4" style="margin-top:6px">Cover &amp; Foundations</div>
        <p class="bd-p" style="margin-top:8px">The rules of the desk: colour, type, space, iconography, accessibility and the responsive grid.</p>
        <div class="bd-stack" style="margin-top:14px;gap:7px">
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">F-01 · Cover &amp; index</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">F-02 · Colour &amp; surfaces</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">F-03 · Typography</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">F-04 · Space, icons &amp; accessibility</span>${icon("arrow-right", 14, 2)}</div>
        </div>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap" style="color:var(--persimmon-700)">Page 01</div>
        <div class="display t-d4" style="margin-top:6px">Components</div>
        <p class="bd-p" style="margin-top:8px">Every reusable part in its states, plus the map from specimen to shadcn/ui and Tailwind tokens.</p>
        <div class="bd-stack" style="margin-top:14px;gap:7px">
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">C-01 · Buttons, inputs &amp; controls</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">C-02 · Badges, cards &amp; navigation</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">C-03 · Overlays, feedback &amp; states</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">C-04 · Design → code handoff</span>${icon("arrow-right", 14, 2)}</div>
        </div>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap" style="color:var(--persimmon-700)">Page 02</div>
        <div class="display t-d4" style="margin-top:6px">Product Screens</div>
        <p class="bd-p" style="margin-top:8px">Thirty-nine frames for the MVP flows — desktop 1440×900, tablet 768×1024 and 1024×768, mobile 390×844.</p>
        <div class="bd-stack" style="margin-top:14px;gap:7px">
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">D01–D05 · Auth &amp; onboarding</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">D06–D15 · Board, list, tasks, dialogs</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">D16–D26 · Trash, members, settings, states</span>${icon("arrow-right", 14, 2)}</div>
          <div class="bd-row" style="justify-content:space-between"><span class="mono-s" style="color:var(--ink-700)">T01–T04 · Tablet · M01–M09 · Mobile</span>${icon("arrow-right", 14, 2)}</div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "01",
    "The four ideas",
    "If a screen feels busy, it is breaking one of these.",
    `<div class="bd-grid c4 g20">
      ${[
        ["01", "Paper, not glass", "Warm paper surfaces, hairline rules and one soft shadow. No glassmorphism, no decorative gradients, no pure black."],
        ["02", "Ink says what matters", "Fraunces sets titles, Geist runs the interface, Geist Mono writes the margin notes. Hierarchy comes from type and rules before colour."],
        ["03", "One persimmon accent", "Persimmon marks the primary action, the active nav item and the open card. Everywhere else, colour carries meaning: cobalt in progress, green done, amber soon, red late."],
        ["04", "Quietly tactile", "Cards sit on the page like index cards: dashed footer rule, left status edge, numbered columns. Depth appears only for things you can move or open."]
      ]
        .map(
          ([n, t, d]) => `<div class="bd-card" style="display:flex;flex-direction:column;gap:8px;min-height:176px">
        <div class="kicker" style="color:var(--persimmon-700)">${n}</div>
        <div class="display t-d5">${t}</div>
        <p class="bd-p">${d}</p>
      </div>`
        )
        .join("")}
    </div>`
  )}
  `;
  return sheet({
    id: "F-01",
    slug: "f01-cover",
    title: "F-01 · Cover & index",
    group: "foundation",
    kicker: "Taskflow · Product Design · MVP · Stage 1",
    heading: `Editorial <em>Desk.</em>`,
    lede: "A warm, paper-and-ink design language for a small-team task board. This file is the visual source of truth for Taskflow: rules on 00 — Cover & Foundations, reusable parts on 01 — Components, and the product itself on 02 — Product Screens.",
    body
  });
}

/* ==========================================================================
   F-02 · Colour & surfaces
   ========================================================================== */
function f02() {
  const paper = [
    ["paper-25", "#fcfbf8", "hover sheets, lightest wash"],
    ["paper-50", "#faf7f1", "quiet panels, drawers, dialogs"],
    ["paper-100", "#f5f1e8", "app canvas"],
    ["paper-150", "#ede8dc", "inset fields, tracks, soft chips"],
    ["paper-200", "#e9e2d5", "neutral badges, segmented track"],
    ["paper-300", "#dcd4c5", "hairline borders, card outline"],
    ["paper-400", "#c6bcaa", "strong borders, handles, disabled marks"]
  ];
  const ink = [
    ["ink-300", "#b4ac9e", "secondary text on dark (8.24:1)"],
    ["ink-400", "#8a8377", "muted meta on dark (4.94:1)"],
    ["ink-500", "#6a6357", "muted text on paper (5.27:1)"],
    ["ink-600", "#4a453c", "secondary text on paper (8.44:1)"],
    ["ink-700", "#35312b", "labels, strong icons, avatars"],
    ["ink-900", "#1b1a17", "primary text, column rules"],
    ["ink-950", "#151310", "sidebar, cover panel, toasts"]
  ];
  const persimmon = [
    ["persimmon-100", "#fbe7df", "soft fill: active chips, badge bg", ""],
    ["persimmon-200", "#f6cdbd", "border on soft fills, hot edges", ""],
    ["persimmon-400", "#ee7a54", "accent on dark (6.66:1 on ink-950)", ""],
    ["persimmon-500", "#e4552b", "brand mark, dots, FAB, selected edge", "3.73:1 — non-text"],
    ["persimmon-600", "#c7441d", "primary button fill (4.91:1 with white)", "AA"],
    ["persimmon-700", "#a53816", "hover, accent text on paper (5.86:1)", "AA"],
    ["persimmon-900", "#8a2f12", "pressed state, deepest accent", "AA"]
  ];
  const hues = [
    {
      name: "Cobalt",
      role: "In progress · focus · information",
      sw: [["cobalt-100", "#e6ecfd"], ["cobalt-500", "#2f5bea"], ["cobalt-700", "#1c3aa3"]],
      notes: "Progress badge &amp; dot, focus ring (500 at 28%), info banners. Never used for primary actions."
    },
    {
      name: "Amber",
      role: "Due today · medium priority · pending",
      sw: [["amber-100", "#fbf0d7"], ["amber-500", "#d08a0a"], ["amber-700", "#855403"]],
      notes: "Due-today badge and card edge (500), medium priority, pending invitations. Text always amber-700."
    },
    {
      name: "Green",
      role: "Done · live · success",
      sw: [["green-100", "#dff2e8"], ["green-600", "#2a7355"], ["green-700", "#1f5c44"]],
      notes: "Done badge, completion check, live dot (600), success toast and banner. Text green-700."
    },
    {
      name: "Red",
      role: "Overdue · high priority · danger",
      sw: [["red-100", "#fbe3df"], ["red-600", "#b7372c"], ["red-700", "#942a21"]],
      notes: "Overdue edge (600), high priority, destructive buttons (600 fill, white text 5.84:1), error helpers."
    }
  ];

  const body = `
  ${sec(
    "01",
    "Paper &amp; ink",
    "Warm neutrals only. Paper is never pure white except for raised surfaces; ink is never pure black.",
    `<div class="bd-grid c7 g12">
      ${paper.map(([n, h, u]) => sw({ name: n, hex: h, use: u, v: `--${n}` })).join("")}
    </div>
    <div class="bd-grid c7 g12" style="margin-top:16px">
      ${ink.map(([n, h, u]) => sw({ name: n, hex: h, use: u, v: `--${n}` })).join("")}
    </div>`
  )}

  ${sec(
    "02",
    "Persimmon — the single accent",
    "One accent, used sparingly. 600 is the action and link colour; 500 is reserved for the mark, dots and non-text edges.",
    `<div class="bd-grid c7 g12">
      ${persimmon.map(([n, h, u, tag]) => sw({ name: n, hex: h, use: u, v: `--${n}`, tag })).join("")}
    </div>`
  )}

  ${sec(
    "03",
    "Supporting hues",
    "Four hues, three stops each. 100 is the badge / banner background, the mid stop draws dots, edges and focus, the 700 stop writes text.",
    `<div class="bd-grid c4 g20">
      ${hues
        .map(
          (x) => `<div class="bd-card">
        <div class="bd-row" style="justify-content:space-between"><div class="bd-h3">${x.name}</div><div class="bd-cap">${x.role}</div></div>
        <div class="bd-grid c3 g12" style="margin-top:14px">
          ${x.sw
            .map(
              ([n, h]) => `<div class="sw">
            <div class="sw-chip" style="height:58px;background:${h}"></div>
            <div class="sw-name" style="font-size:10px">${n}</div>
            <div class="sw-hex">${h.toUpperCase()}</div>
          </div>`
            )
            .join("")}
        </div>
        <p class="bd-p" style="margin-top:12px">${x.notes}</p>
      </div>`
        )
        .join("")}
    </div>`
  )}

  ${sec(
    "04",
    "Semantic colour pairs",
    "Every badge, banner and button is a tested foreground/background pair. Ratios are WCAG 2.x contrast values from the token hex codes.",
    `<div class="bd-grid c2 g12">
      ${pair({ chipHtml: `<span class="badge todo"><span class="dot"></span>To do</span>`, hexText: "ink-600 #4A453C on paper-200 #E9E2D5", ratio: "7.39:1", title: "Status · To do" })}
      ${pair({ chipHtml: `<span class="badge progress"><span class="dot"></span>In progress</span>`, hexText: "cobalt-700 #1C3AA3 on cobalt-100 #E6ECFD", ratio: "8.14:1", title: "Status · In progress" })}
      ${pair({ chipHtml: `<span class="badge done"><span class="dot"></span>Done</span>`, hexText: "green-700 #1F5C44 on green-100 #DFF2E8", ratio: "6.74:1", title: "Status · Done" })}
      ${pair({ chipHtml: badgePriority("high"), hexText: "red-700 #942A21 on red-100 #FBE3DF", ratio: "6.57:1", title: "Priority · High" })}
      ${pair({ chipHtml: badgePriority("medium"), hexText: "amber-700 #855403 on amber-100 #FBF0D7", ratio: "5.68:1", title: "Priority · Medium" })}
      ${pair({ chipHtml: badgePriority("low"), hexText: "ink-600 #4A453C on paper-200 #E9E2D5", ratio: "7.39:1", title: "Priority · Low" })}
      ${pair({ chipHtml: `<span class="badge overdue">Overdue · 3d</span>`, hexText: "red-700 #942A21 on red-100 #FBE3DF", ratio: "6.57:1", title: "Due · Overdue" })}
      ${pair({ chipHtml: `<span class="badge today">Due today</span>`, hexText: "amber-700 #855403 on amber-100 #FBF0D7", ratio: "5.68:1", title: "Due · Today" })}
      ${pair({ chipHtml: `<span class="badge accent"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><circle cx="7.5" cy="15.5" r="5.5"/></svg>Owner</span>`, hexText: "persimmon-700 #A53816 on persimmon-100 #FBE7DF", ratio: "5.54:1", title: "Role · Owner" })}
      ${pair({ chipHtml: `<span style="display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:10px;background:var(--persimmon-600);color:#fff;font-weight:600;font-size:13px">Save changes</span>`, hexText: "#FFFFFF on persimmon-600 #C7441D", ratio: "4.91:1", title: "Action · Primary button" })}
      ${pair({ chipHtml: `<span style="display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:10px;background:var(--red-600);color:#fff;font-weight:600;font-size:13px">Delete permanently</span>`, hexText: "#FFFFFF on red-600 #B7372C", ratio: "5.84:1", title: "Action · Destructive button" })}
      ${pair({ chipHtml: `<span class="kicker" style="color:var(--persimmon-700)">Studio North · Owner only</span>`, hexText: "persimmon-700 #A53816 on paper-100 #F5F1E8", ratio: "5.86:1", title: "Text · Kicker accent" })}
    </div>`
  )}

  ${sec(
    "05",
    "Semantic aliases",
    "Components never reference primitives directly — they consume these aliases so the theme can move in one place.",
    `<div class="bd-grid c3 g12">
      ${[
        ["--bg-canvas", "paper-100", "#f5f1e8", "App background"],
        ["--bg-surface", "white", "#ffffff", "Cards, tables, inputs"],
        ["--bg-quiet", "paper-50", "#faf7f1", "Drawers, dialogs, column panels"],
        ["--bg-subtle", "paper-200", "#e9e2d5", "Segmented track, neutral badges"],
        ["--bg-inset", "paper-150", "#ede8dc", "Inset / locked fields"],
        ["--bg-inverse", "ink-950", "#151310", "Sidebar, cover panel, toast"],
        ["--bg-accent", "persimmon-600", "#c7441d", "Primary button fill"],
        ["--bg-accent-soft", "persimmon-100", "#fbe7df", "Active chip, soft accent fill"],
        ["--brand-persimmon", "persimmon-500", "#e4552b", "Mark, dots, FAB, selected edge"],
        ["--text-primary", "ink-900", "#1b1a17", "Headings, titles, values"],
        ["--text-secondary", "ink-600", "#4a453c", "Body copy, helper text"],
        ["--text-muted", "ink-500", "#6a6357", "Kickers, meta, placeholders"],
        ["--text-on-inverse", "paper-50", "#faf7f1", "Text on ink-950 (17.34:1)"],
        ["--text-accent", "persimmon-700", "#a53816", "Links, accent kickers"],
        ["--border-default", "paper-300", "#dcd4c5", "Inputs, cards, table edges"],
        ["--border-strong", "ink-900", "#1b1a17", "Column head rule, masthead"],
        ["--border-focus", "cobalt-500", "#2f5bea", "Focus outline + 3px 28% ring"],
        ["--bg-scrim", "ink-950 / 56%", "rgba(21,19,16,.56)", "Behind drawers and dialogs"]
      ]
        .map(
          ([a, p, h, u]) => `<div class="bd-row" style="gap:11px;padding:9px 12px;border-radius:12px;background:#fff;border:1px solid var(--paper-200)">
        <span style="width:30px;height:30px;border-radius:8px;background:${h};border:1px solid rgba(27,26,23,.12);flex:none"></span>
        <div style="min-width:0;flex:1"><div class="mono-s" style="color:var(--ink-900)">${a}</div><div class="bd-cap" style="letter-spacing:.04em;text-transform:none;font-size:10px">${p} · ${u}</div></div>
      </div>`
        )
        .join("")}
    </div>`
  )}

  ${sec(
    "06",
    "Rules of colour",
    "",
    `<div class="bd-grid c2 g20">
      <div class="bd-card">
        <div class="bd-row" style="gap:8px"><span class="chk">${icon("check", 11, 3)}</span><div class="bd-h3">Do</div></div>
        <ul class="bd-p" style="margin:10px 0 0;padding-left:18px;line-height:24px">
          <li>Pair colour with a word or a shape — status pills always carry a label, priority always shows bars.</li>
          <li>Use <b>persimmon-600</b> for primary actions and <b>persimmon-700</b> for accent text on paper.</li>
          <li>Keep the canvas paper-100; let white cards and paper-50 drawers create the layers.</li>
          <li>Use the -700 text stop on every -100 soft background.</li>
        </ul>
      </div>
      <div class="bd-card">
        <div class="bd-row" style="gap:8px"><span class="chk" style="background:var(--red-100);color:var(--red-700)">${icon("x", 11, 3)}</span><div class="bd-h3">Don't</div></div>
        <ul class="bd-p" style="margin:10px 0 0;padding-left:18px;line-height:24px">
          <li>Don't set white text on persimmon-500 (3.73:1 — fails AA for button labels).</li>
          <li>Don't use pure black, cool grays, or decorative gradients and glows.</li>
          <li>Don't borrow red, amber, green or cobalt for decoration; they always mean something.</li>
          <li>Don't make colour the only signal for status, priority or overdue.</li>
        </ul>
      </div>
    </div>`
  )}
  `;
  return sheet({
    id: "F-02",
    slug: "f02-color",
    title: "F-02 · Colour & surfaces",
    group: "foundation",
    kicker: "00 — Cover & Foundations · Colour",
    heading: `Warm paper, dark ink, <em>one accent.</em>`,
    lede: "Seven paper steps, seven ink steps, one persimmon accent and four supporting hues. Every pairing shown here was checked for WCAG 2.x contrast from the token hex values.",
    body
  });
}

export const boardsA = [f01(), f02()];
