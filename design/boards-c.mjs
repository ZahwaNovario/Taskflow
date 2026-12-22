// Taskflow design kit — Component boards C-01 (controls) and C-02 (badges, cards, navigation).
import { members, memberList, tasks, taskById, memberKeys } from "./data.mjs";
import { esc, icon, avatar, badgeStatus, badgePriority, dueChip, btn, ibtn, seg, langSwitch, chip, taskCard, logo } from "./ui.mjs";
import { sidebar, listRows } from "./shell.mjs";
import { sec, sheet, specBox, tyRow } from "./board-kit.mjs";

/* ==========================================================================
   C-01 · Buttons, inputs & controls
   ========================================================================== */
function c01() {
  const row = (label, items) => `<div class="bd-row" style="gap:16px;align-items:flex-start">
    <div class="bd-cap" style="width:92px;flex:none;padding-top:11px">${label}</div>
    <div class="spec-row" style="flex:1;margin-top:0">${items.join("")}</div>
  </div>`;

  const states = (label, items) => `<div class="spec-col" style="gap:9px"><div class="bd-cap">${label}</div><div class="spec-row">${items.join("")}</div></div>`;

  const menuItem = (inner, { hover = false, check = false, danger = false } = {}) =>
    `<div class="menu-item${hover ? " hover" : ""}${danger ? " danger" : ""}">${inner}${check ? `<span class="spacer"></span><span style="color:var(--persimmon-700)">${icon("check", 15, 2.2)}</span>` : ""}</div>`;

  const body = `
  ${sec(
    "01",
    "Buttons",
    "One primary action per view. Primary uses persimmon-600 so white labels pass AA (4.91:1). Focus is always a cobalt ring.",
    `<div class="bd-card plain" style="padding:22px 24px">
      <div class="spec-col" style="gap:16px">
        ${row("Primary", [btn("New task", { ic: "plus" }), btn("New task", { ic: "plus", cls: "hover" }), btn("New task", { ic: "plus", cls: "pressed" }), btn("New task", { ic: "plus", cls: "focus", style: "box-shadow:var(--focus-ring)" }), btn("New task", { ic: "plus", disabled: true }), btn("Creating…", { loading: true, cls: "loading" })])}
        ${row("Secondary", [btn("Invite member", { v: "secondary" }), btn("Invite member", { v: "secondary", cls: "hover" }), btn("Invite member", { v: "secondary", cls: "pressed" }), btn("Invite member", { v: "secondary", cls: "focus", style: "box-shadow:var(--focus-ring)" }), btn("Invite member", { v: "secondary", disabled: true })])}
        ${row("Ghost", [btn("Discard", { v: "ghost" }), btn("Discard", { v: "ghost", cls: "hover" }), btn("Discard", { v: "ghost", cls: "pressed" }), btn("Discard", { v: "ghost", disabled: true }), `<span class="btn ghost" style="color:var(--persimmon-700);font-weight:600">View activity ${icon("arrow-right", 16, 2)}</span>`])}
        ${row("Danger", [btn("Delete permanently", { v: "danger", ic: "trash" }), btn("Delete permanently", { v: "danger", ic: "trash", cls: "hover" }), btn("Delete permanently", { v: "danger", ic: "trash", disabled: true }), btn("Move to Trash", { v: "danger-soft", ic: "trash" }), btn("Move to Trash", { v: "danger-soft", ic: "trash", cls: "hover" })])}
        ${row("Sizes", [`<span class="flex items-center gap-2">${btn("Small", { s: "sm", ic: "plus" })}${btn("Default", { ic: "plus" })}${btn("Large", { s: "lg", ic: "plus" })}</span><span style="width:260px">${btn("Create workspace", { v: "primary", s: "lg", block: true, icR: "arrow-right" })}</span><span class="flex items-center gap-2">${ibtn("plus", { title: "Icon default" })}${ibtn("plus", { cls: "hover", title: "hover" })}${ibtn("search", { cls: "outline", title: "outline" })}${ibtn("x", { s: "sm", title: "small" })}${ibtn("sliders", { cls: "focus", title: "focus" })}<span class="ibtn disabled">${icon("lock", 18, 1.9)}</span></span>`])}
      </div>
      <div class="divider" style="margin:22px 0 20px"></div>
      <div class="bd-card dark" style="padding:20px 22px;border-radius:14px">
        <div class="bd-cap" style="color:var(--ink-400);margin-bottom:12px">On dark surfaces — sidebar, auth panel, toasts</div>
        <div class="spec-row">
          ${btn("New task", { ic: "plus" })}
          ${btn("Invite member", { v: "on-dark" })}
          ${btn("Invite member", { v: "on-dark", cls: "hover", style: "background:rgba(250,247,241,.14)" })}
          <span class="btn ghost" style="color:var(--persimmon-400);font-weight:600">Resend link ${icon("arrow-right", 16, 2)}</span>
          ${ibtn("globe", { v: "dark", title: "Language" })}${ibtn("log-out", { v: "dark", cls: "hover", title: "Sign out" })}
          ${seg([{ value: "en", label: "EN" }, { value: "id", label: "ID" }], "en", { dark: true })}
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "02",
    "Inputs &amp; fields",
    "Labels sit above every control — placeholders only show examples, never the label. 40px height on desktop, 10px radius, cobalt focus ring.",
    `<div class="bd-grid c4 g16">
      ${specBox(
        "Text · default",
        "h 40 · r 10",
        `<div class="field"><div class="label">Workspace name</div><div class="input"><span class="val">Studio North</span></div><div class="helper">1–80 characters · Visible to everyone.</div></div>`
      )}
      ${specBox(
        "Text · placeholder",
        "ink-500 placeholder",
        `<div class="field"><div class="label">Work email</div><div class="input"><span class="lead">${icon("mail", 16, 1.9)}</span><span class="ph">you@studio.co</span></div><div class="helper">We'll send a verification link here.</div></div>`
      )}
      ${specBox(
        "Text · focus",
        "cobalt-500 + ring",
        `<div class="field"><div class="label">Email address</div><div class="input focus"><span class="lead">${icon("mail", 16, 1.9)}</span><span class="val">raka@studionorth.co</span></div><div class="helper">Signed in as the workspace owner.</div></div>`
      )}
      ${specBox(
        "Text · error",
        "helper.error",
        `<div class="field"><div class="label">Email address</div><div class="input error"><span class="lead">${icon("mail", 16, 1.9)}</span><span class="val">raka@studio</span></div><div class="helper error">${icon("alert-circle", 12, 2)} Enter a complete email like name@studio.co.</div></div>`
      )}
      ${specBox(
        "Text · locked",
        "read-only value",
        `<div class="field"><div class="label">Email</div><div class="input locked"><span class="val">raka@studionorth.co</span><span class="trail">${icon("lock", 14, 2)}</span></div><div class="helper">Email can't be changed in the app during the MVP.</div></div>`
      )}
      ${specBox(
        "Text · disabled",
        "unavailable",
        `<div class="field"><div class="label">Assignee</div><div class="input disabled"><span class="val">Assigned by owner</span><span class="trail">${icon("lock", 14, 2)}</span></div><div class="helper">Only the owner or creator can change the assignee.</div></div>`
      )}
      ${specBox(
        "Textarea",
        "min-h 104 · optional",
        `<div class="field"><div class="label"><span>Description</span><span class="opt">Optional</span></div><div class="textarea" style="min-height:92px">Check the new hero, pricing table, and contact flow against Raka's notes from Thursday.</div></div>`
      )}
      ${specBox(
        "Select · closed",
        "h 40 · chevron 15",
        `<div class="spec-col" style="gap:12px">
          <div class="field"><div class="label">Status</div><div class="select"><span class="val">${badgeStatus("in_progress", "en")}</span><span class="chev">${icon("chevron-down", 15, 2)}</span></div></div>
          <div class="field"><div class="label">Assignee</div><div class="select"><span class="val">${avatar("dimas", "xs")}<span>Dimas Putra</span></span><span class="chev">${icon("chevron-down", 15, 2)}</span></div></div>
        </div>`
      )}
      ${specBox(
        "Search",
        "⌘K hint",
        `<div class="field"><div class="label">Search</div><div class="search"><span style="color:var(--ink-500)">${icon("search", 16, 2)}</span><span class="txt" style="color:var(--ink-900)">homepage</span><span class="kbd">⌘K</span></div><div class="helper">Searches titles and descriptions of active tasks.</div></div>`
      )}
      ${specBox(
        "Checkbox",
        "18px · auto-save",
        `<div class="spec-col" style="gap:11px">
          <span class="check on"><span class="box">${icon("check", 12, 2.8)}</span>Remember me for 30 days</span>
          <span class="check"><span class="box"></span>Email me about product updates</span>
          <span class="check focus"><span class="box">${icon("check", 12, 2.8)}</span>Keep me signed in (focused)</span>
          <span class="check disabled"><span class="box"></span>Use single sign-on</span>
        </div>`
      )}
      ${specBox(
        "Segmented",
        "track 3px · active white",
        `<div class="spec-col" style="gap:11px;align-items:flex-start">
          ${seg([{ value: "all", label: "All tasks" }, { value: "mine", label: "My tasks" }], "all")}
          ${seg([{ value: "en", label: "English" }, { value: "id", label: "Bahasa Indonesia" }], "id")}
          ${seg([{ value: "a", label: "Week" }, { value: "b", label: "Month" }, { value: "c", label: "Quarter" }], "b", { sm: true })}
        </div>`
      )}
      ${specBox(
        "Chips &amp; language",
        "h 32 · pill",
        `<div class="spec-col" style="gap:11px;align-items:flex-start">
          <div class="bd-row" style="gap:8px">${chip("Assigned to me", { n: 2 })}${chip("Overdue", { n: 1, on: true })}${chip("Filters", { ic: "sliders", on: true, n: 2 })}${chip("Overdue", { on: true, x: true, sm: true })}</div>
          <div class="bd-row" style="gap:8px">${langSwitch("en")}${langSwitch("id")}</div>
        </div>`
      )}
    </div>`
  )}

  ${sec(
    "03",
    "Pickers",
    "Status, assignee and priority open as small menus anchored to the field. Current value carries a check; the whole row is the tap target (34px desktop, 44px mobile).",
    `<div class="bd-card plain" style="padding:20px 22px">
      <div class="bd-grid" style="grid-template-columns:repeat(3, minmax(0, 1fr));gap:20px">
        <div>
          <div class="bd-cap" style="margin-bottom:10px">Status picker</div>
          <div style="position:relative;height:158px">
            <div class="menu" style="left:0;top:0;width:230px">
              <div class="menu-label">Move to status</div>
              ${menuItem(`<span class="sdot todo"></span>To do`)}
              ${menuItem(`<span class="sdot progress"></span>In progress`, { hover: true, check: true })}
              ${menuItem(`<span class="sdot done"></span>Done`)}
            </div>
          </div>
        </div>
        <div>
          <div class="bd-cap" style="margin-bottom:10px">Priority picker</div>
          <div style="position:relative;height:158px">
            <div class="menu" style="left:0;top:0;width:230px">
              <div class="menu-label">Set priority</div>
              ${menuItem(badgePriority("low"))}
              ${menuItem(badgePriority("medium"), { hover: true, check: true })}
              ${menuItem(badgePriority("high"))}
            </div>
          </div>
        </div>
        <div>
          <div class="bd-cap" style="margin-bottom:10px">Assignee picker · owner / creator only</div>
          <div style="position:relative;height:300px">
            <div class="menu" style="left:0;top:0;width:250px">
              <div class="menu-label">Assign to</div>
              ${menuItem(`${avatar(null, "xs")}<span style="color:var(--ink-500)">Unassigned</span>`)}
              <div class="menu-sep"></div>
              ${memberKeys.map((k) => menuItem(`${avatar(k, "xs")}<span>${esc(members[k].name)}</span>${k === "raka" ? `<span class="bd-cap" style="font-size:9px;margin-left:4px">Owner</span>` : ""}`, { hover: k === "dimas", check: k === "dimas" })).join("")}
            </div>
          </div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "04",
    "Control specs",
    "Shared across desktop, tablet and mobile. Mobile raises inputs to 46px and menu rows to 44px for comfortable thumbs.",
    `<table class="bd-table">
      <tr><th style="width:200px">Control</th><th style="width:250px">Base in code</th><th style="width:190px">Size</th><th>Tokens &amp; notes</th></tr>
      <tr><td><b>Button</b></td><td><code>Button</code> (shadcn)</td><td>40px · sm 32 · lg 48</td><td>Radius <code>--radius-md</code> (10px), 12px at lg. Gap 8px. Weight 600. Disabled = paper-200 fill, ink-400 label.</td></tr>
      <tr><td><b>Icon button</b></td><td><code>Button</code> size="icon"</td><td>36px · sm 28</td><td>Radius 10px; outline variant = white fill + paper-300 border. Always pass an accessible label.</td></tr>
      <tr><td><b>Input / Select</b></td><td><code>Input</code>, <code>Select</code></td><td>40px · mobile 46</td><td>White fill, paper-300 border, 1px inner shadow. Focus: cobalt-500 border + <code>--focus-ring</code>.</td></tr>
      <tr><td><b>Textarea</b></td><td><code>Textarea</code></td><td>min 104px · drawer 86px</td><td>15/22 body, 10px/12px padding. Resize vertical only.</td></tr>
      <tr><td><b>Checkbox</b></td><td><code>Checkbox</code></td><td>18px box · r 6</td><td>Checked = persimmon-500 fill, white check. Label 13/18 in ink-600.</td></tr>
      <tr><td><b>Chip / filter</b></td><td><code>Button</code> variant outline pill</td><td>32px · sm 28</td><td>Count in mono 11/600. Active: persimmon-100 fill, persimmon-200 border, persimmon-700 text.</td></tr>
      <tr><td><b>Segmented</b></td><td><code>Tabs</code> (shadcn) styled</td><td>Track 36px · option 30px</td><td>Track paper-200, active option white with soft shadow, 13/600.</td></tr>
      <tr><td><b>Menu item</b></td><td><code>DropdownMenu</code> / <code>Select</code></td><td>34px · mobile 44</td><td>8px radius, 9px horizontal padding, hover paper-150; check mark persimmon-700.</td></tr>
    </table>`
  )}
  `;
  return sheet({
    id: "C-01",
    slug: "c01-controls",
    title: "C-01 · Buttons, inputs & controls",
    group: "component",
    kicker: "01 — Components · Controls",
    heading: `Controls that feel <em>pressed</em> into paper.`,
    lede: "Buttons, fields, checkboxes, segmented controls, chips and pickers — each in its default, hover, pressed, focus, disabled and error states, matched to the shadcn/ui primitives they become in code.",
    body
  });
}

/* ==========================================================================
   C-02 · Badges, avatars, cards & navigation
   ========================================================================== */
function c02() {
  const palette = [
    ["RW", "Raka Wijaya", "persimmon-600", "#c7441d", "Owner"],
    ["MK", "Maya Kusuma", "cobalt-600", "#2347c4", "Member"],
    ["DP", "Dimas Putra", "green-600", "#2a7355", "Member"],
    ["SW", "Sari Wulandari", "amber-700", "#855403", "Member"],
    ["TH", "Theo Hartanto", "ink-700", "#35312b", "Member"]
  ];
  const stateCards = [
    ["Default", "T-018", {}],
    ["Overdue", "T-013", {}],
    ["Due today", "T-014", {}],
    ["Done", "T-011", {}],
    ["Selected", "T-014", { selected: true }],
    ["Compact", "T-012", { compact: true }]
  ];
  const sampleRow = tasks.slice(0, 2);

  const body = `
  ${sec(
    "01",
    "Badges &amp; signals",
    "Shape and text always repeat what colour says. Status = dot + word, priority = three bars + word, due = calendar or a filled badge.",
    `<div class="bd-grid c4 g16">
      <div class="bd-card plain">
        <div class="bd-cap">Status</div>
        <div class="bd-stack" style="margin-top:12px;align-items:flex-start;gap:9px">${badgeStatus("todo", "en")}${badgeStatus("in_progress", "en")}${badgeStatus("done", "en")}</div>
        <p class="bd-p" style="margin-top:12px">Dot colours: ink-400, cobalt-500, green-600. Labels: To do · In progress · Done.</p>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap">Priority</div>
        <div class="bd-stack" style="margin-top:12px;align-items:flex-start;gap:9px">${badgePriority("low", "en")}${badgePriority("medium", "en")}${badgePriority("high", "en")}</div>
        <p class="bd-p" style="margin-top:12px">1, 2 or 3 bars light up. Low = neutral, Medium = amber, High = red.</p>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap">Due signals</div>
        <div class="bd-stack" style="margin-top:12px;align-items:flex-start;gap:9px">
          <span class="due">${icon("calendar", 13, 2)}Fri, 25 Dec</span>
          <span class="badge today">Due today</span>
          <span class="badge overdue">Overdue · 3d</span>
        </div>
        <p class="bd-p" style="margin-top:12px">Normal dates stay quiet. Today turns amber; past-due turns red and adds a 3px left edge on the card.</p>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap">Roles &amp; meta</div>
        <div class="bd-row" style="margin-top:12px;gap:8px">
          <span class="badge accent">${icon("key", 11, 2.2)}Owner</span>
          <span class="badge neutral">Member</span>
          <span class="pill-note accent">You</span>
          <span class="pill-note">View only</span>
          <span class="pill-note red">${icon("lock", 12, 2)}Owner only</span>
        </div>
        <div class="bd-row" style="margin-top:10px;gap:8px"><span class="pill-note green">${icon("check", 12, 2.4)}Saved</span><span class="pill-note blue">${icon("info", 12, 2)}Info</span><span class="pill-note">${icon("clock", 12, 2)}Updated 2h ago</span></div>
        <p class="bd-p" style="margin-top:12px">Role pills, read-only notes, pending invitations and state chips.</p>
      </div>
    </div>`
  )}

  ${sec(
    "02",
    "Avatars",
    "Initials only — no photos, no illustrated faces. Each member keeps one colour everywhere in the product.",
    `<div class="bd-split wide-left g20">
      <div class="bd-card plain" style="padding:22px 24px">
        <div class="bd-row" style="align-items:flex-end;gap:24px">
          ${[["xs", "22"], ["sm", "24"], ["", "28"], ["lg", "36"], ["xl", "48"], ["xxl", "64"]].map(([s, px]) => `<div style="display:flex;flex-direction:column;align-items:center;gap:8px">${avatar("raka", s)}<div class="bd-cap" style="letter-spacing:.04em">${s || "md"} · ${px}</div></div>`).join("")}
          <div style="display:flex;flex-direction:column;align-items:center;gap:8px">${avatar(null)}<div class="bd-cap" style="letter-spacing:.04em">unassigned</div></div>
        </div>
        <div class="divider" style="margin:20px 0 18px"></div>
        <div class="bd-row" style="gap:22px;align-items:center">
          <div class="flex" style="gap:0">
            ${["raka", "maya", "dimas", "sari"].map((k, i) => `<span style="margin-left:${i ? "-8px" : "0"};border-radius:999px;box-shadow:0 0 0 2px #fff;display:inline-flex">${avatar(k, "md")}</span>`).join("")}
            <span style="margin-left:-8px;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:999px;background:var(--paper-200);color:var(--ink-600);font-family:var(--font-mono);font-size:9px;font-weight:600;box-shadow:0 0 0 2px #fff">+1</span>
          </div>
          <span class="bd-p" style="max-width:420px">Stack avatars only in invitation summaries and “who's here” blocks. In lists, every name keeps its own avatar and text.</span>
        </div>
      </div>
      <div class="bd-card" style="padding:18px 20px">
        <div class="bd-cap">Palette — one colour per person</div>
        <div class="bd-stack" style="margin-top:12px;gap:9px">
          ${palette
            .map(
              ([ini, name, tok, hex, role]) => `<div class="bd-row" style="gap:10px"><span class="avatar ${ini === "RW" ? "av-rw" : ini === "MK" ? "av-mk" : ini === "DP" ? "av-dp" : ini === "SW" ? "av-sw" : "av-th"}" style="width:28px;height:28px;font-size:10px">${ini}</span><span style="flex:1;font-size:13px;font-weight:500;color:var(--ink-900)">${name}</span><span class="mono-s" style="color:var(--ink-500)">${tok} · ${hex}</span><span class="bd-cap" style="width:48px;text-align:right">${role}</span></div>`
            )
            .join("")}
        </div>
        <p class="bd-p" style="margin-top:12px">White initials on every swatch pass AA for bold 10–20px labels. Unassigned is a paper-150 circle with an ink-500 person glyph.</p>
      </div>
    </div>`
  )}

  ${sec(
    "03",
    "Task card anatomy",
    "The index card is the core object of the product. Six parts, always in the same order, at every breakpoint.",
    `<div class="bd-split wide-left g20">
      <div>
        <div class="bd-card" style="background:var(--paper-50);padding:30px 26px 26px;display:flex;justify-content:center">
          <div style="position:relative;width:360px">
            ${taskCard(taskById("T-014"), { lang: "en" })}
            <span class="anno-dot" style="left:34px;top:-11px">1</span>
            <span class="anno-dot" style="right:56px;top:-11px">2</span>
            <span class="anno-dot" style="left:-11px;top:62px">3</span>
            <span class="anno-dot" style="left:-11px;bottom:52px">4</span>
            <span class="anno-dot" style="left:14px;bottom:-11px">5</span>
            <span class="anno-dot" style="right:12px;bottom:-11px">6</span>
          </div>
        </div>
        <div class="bd-card plain" style="margin-top:16px;padding:18px 20px">
          <div class="bd-cap" style="margin-bottom:10px">Column header &amp; empty column</div>
          <div class="bd-grid c2 g20">
            <div>
              <div class="bcol-head"><span class="bcol-idx">01</span><span class="bcol-title"><span class="sdot todo"></span>To do</span><span class="bcol-count">3</span><span class="bcol-add">${ibtn("plus", { s: "sm", title: "Add task to To do" })}</span></div>
              <div class="bcol-empty" style="text-align:left;padding:12px 14px">Nothing here with these filters.</div>
            </div>
            <div>
              <div class="bcol-head"><span class="bcol-idx">03</span><span class="bcol-title"><span class="sdot done"></span>Done</span><span class="bcol-count">2</span><span class="bcol-add">${ibtn("plus", { s: "sm", title: "Add task to Done" })}</span></div>
              <div class="bd-p">2px ink-900 rule under each header, numbered 01–03 in mono, count in a paper-200 pill, add button on the right.</div>
            </div>
          </div>
        </div>
      </div>
      <div class="bd-card plain" style="padding:18px 22px">
        ${[
          ["Priority badge", "Bars carry urgency: 1 bar Low (neutral), 2 bars Medium (amber), 3 bars High (red). Always paired with the word."],
          ["Due signal", "Calendar + date when on track. “Due today” turns amber, card gets a 3px amber left edge. Overdue turns red with “Overdue · 3d”. No due date shows nothing."],
          ["Title", "Geist 15/21, weight 500, ink-900, up to three lines. The whole card opens the task; the title is never a separate button."],
          ["Dashed footer rule", "A 1px dashed paper-300 rule separates the work from its ownership — a quiet stitch, like a tear line on a ticket."],
          ["Assignee", "Avatar xs + first name for the current viewer (“You”), or full name for others, or a dashed empty avatar + “Unassigned” in ink-500. First name is enough on cards."],
          ["Task ID", "Mono 10.5, ink-500, e.g. T-014. Never translated; used in links, activity and Trash."]
        ]
          .map(([t, d], i) => `<div class="anno-item"><span class="n">${i + 1}</span><div><div class="at">${t}</div><div class="ad">${d}</div></div></div>`)
          .join("")}
        <div class="ro-note" style="margin-top:12px">${icon("info", 15, 1.9)}<span><b style="color:var(--ink-900)">Hover:</b> border shifts to paper-400 and the card lifts 1px. <b style="color:var(--ink-900)">Open:</b> 10% darker selected border in persimmon-500 before the drawer slides in.</span></div>
      </div>
    </div>`
  )}

  ${sec(
    "04",
    "Card states",
    "Same structure, six readings. Done never removes the card from the board — it stays in the Done column, read back in quieter ink.",
    `<div class="bd-grid c3 g16">
      ${stateCards
        .map(
          ([label, id, opts]) => `<div class="state-cell">
        <div class="lbl">${label}<span>${id}${opts.selected ? " · selected" : opts.compact ? " · popover / mobile" : ""}</span></div>
        ${taskCard(taskById(id), { lang: "en", ...opts })}
      </div>`
        )
        .join("")}
    </div>`
  )}

  ${sec(
    "05",
    "Navigation",
    "Desktop sidebar 244px, tablet rail 72px, mobile bottom bar 72px. The active item is the only paper-on-ink block — plus one persimmon icon.",
    `<div class="bd-grid" style="grid-template-columns:244px 72px 390px minmax(0,1fr);gap:20px;align-items:start">
      <div style="height:616px">${sidebar({ user: "raka", lang: "en", active: "board" })}</div>
      <div style="height:616px">${sidebar({ user: "raka", lang: "en", active: "board", rail: true })}</div>
      <div class="bd-stack">
        <div style="position:relative;height:128px;border-radius:16px;overflow:hidden;border:1px solid var(--paper-300);background:var(--paper-100)"><span class="fab" style="bottom:84px;right:16px">${icon("plus", 24, 2.2)}</span>${bottomNavHtml("raka", "en", "board")}</div>
        <div class="bd-card" style="padding:16px">
          <div class="bd-cap">Member sidebar</div>
          <p class="bd-p" style="margin-top:6px">Members get the same sidebar without Trash. If they open <code class="code">/trash</code> directly, the app answers with a forbidden card and a link back to the board — the owner-only check is enforced again in the database.</p>
        </div>
        <div class="bd-card" style="padding:16px">
          <div class="bd-cap">Mobile bottom bar</div>
          <p class="bd-p" style="margin-top:6px">Board · My tasks · Members · Trash (owner) or Settings (member). The FAB sits 86px from the bottom, above the bar.</p>
        </div>
      </div>
      <div class="bd-card plain" style="padding:16px 20px">
        ${[
          ["Active item", "Paper-50 fill, ink-900 label, persimmon-600 icon. Counts switch from translucent white to paper-200 with ink-700 text."],
          ["Workspace block", "Name in Fraunces 19, meta in mono 10.5 (5 members · 8 tasks). Tapping it does nothing in the MVP — renaming lives in Settings."],
          ["Groups", "Workspace (Board, List, My tasks) and Manage (Members, Trash, Settings) for owners; Team (Members, Settings) for members. Labels in mono 10 uppercase."],
          ["Language switch", "EN / ID segmented control pinned above the user block, saved to the profile and mirrored to localStorage."],
          ["User block", "Avatar + name + role label, with a 36px sign-out icon button on the right."],
          ["Icon rail (tablet)", "Same items as 44px square targets, count badges pinned to the corner, expand chevron below the divider."],
          ["Mobile bar", "Four destinations, active pill behind the icon (persimmon-100 / persimmon-700). Labels never truncate."]
        ]
          .map(([t, d]) => `<div class="anno-item"><div><div class="at">${t}</div><div class="ad">${d}</div></div></div>`)
          .join("")}
      </div>
    </div>`
  )}

  ${sec(
    "06",
    "List rows",
    "The list view reuses the same badges and avatars. Columns: Task (title + ID + creator), Status, Priority, Assignee, Due date, actions. Rows are 60px.",
    `<div>${listRows({ user: "raka", lang: "en", list: sampleRow })}</div>`
  )}
  `;
  return sheet({
    id: "C-02",
    slug: "c02-badges-cards-nav",
    title: "C-02 · Badges, avatars, cards & navigation",
    group: "component",
    kicker: "01 — Components · Signals, cards & navigation",
    heading: `Index cards, <em>initialled</em> badges, one dark rail.`,
    lede: "The parts that repeat on every screen: status and priority signals, five member avatars, the task card in six states, the column header, the list row, and the three navigation forms across breakpoints.",
    body
  });
}

function bottomNavHtml(user, lang, active) {
  const owner = members[user].role === "owner";
  const t = (k) => (lang === "id" ? { board: "Papan", my: "Tugas saya", members: "Anggota", trash: "Tempat sampah", settings: "Pengaturan" }[k] : { board: "Board", my: "My tasks", members: "Members", trash: "Trash", settings: "Settings" }[k]);
  const items = [
    { key: "board", ic: "columns" },
    { key: "my", ic: "check-circle" },
    { key: "members", ic: "users" },
    owner ? { key: "trash", ic: "trash" } : { key: "settings", ic: "sliders" }
  ];
  return `<nav class="bnav" style="height:72px">${items.map((it) => `<span class="bnav-item${it.key === active ? " on" : ""}"><span class="ic">${icon(it.ic, 19, 1.9)}</span><span>${esc(t(it.key))}</span></span>`).join("")}</nav>`;
}

export const boardsC = [c01(), c02()];
