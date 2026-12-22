// Taskflow design kit — Component boards C-03 (overlays, feedback, states) and C-04 (handoff).
import { taskById, memberKeys, members } from "./data.mjs";
import { esc, icon, avatar, badgeStatus, badgePriority, btn, ibtn, taskCard } from "./ui.mjs";
import { taskDrawer } from "./shell.mjs";
import { sec, sheet, specBox, specLabel, tyRow, yes, no, lock } from "./board-kit.mjs";

/* ==========================================================================
   C-03 · Overlays, feedback & states
   ========================================================================== */
function c03() {
  const dlg = ({ iconName, tone = "", kicker, title, body, foot, width = 440 }) => `<div class="dialog-wrap"><div class="dialog" style="width:${width}px;padding:24px 24px 20px">
    <div class="dialog-icon ${tone}">${icon(iconName, 21, 1.9)}</div>
    <div class="kicker">${kicker}</div>
    <h3 class="dialog-title" style="margin-top:6px">${title}</h3>
    <div class="dialog-body">${body}</div>
    <div class="dialog-foot">${foot}</div>
  </div></div>`;

  const toast = ({ tone = "", ic = "check", html, action = "" }) => `<div class="toast" style="position:relative;max-width:430px;min-width:0;width:100%">
    <span class="tic ${tone}">${icon(ic, 14, 2.2)}</span><span class="tx">${html}</span>${action ? `<span class="ta">${action}</span>` : ""}
  </div>`;

  const body = `
  ${sec(
    "01",
    "Task drawer",
    "560px wide on desktop, 480px on tablet, full-screen view on mobile. Header stays pinned, the body scrolls, the footer sticks.",
    `<div class="bd-split wide-left g20">
      <div class="mini-drawer">${taskDrawer({ task: taskById("T-014"), viewer: "raka", lang: "en" })}</div>
      <div class="bd-stack">
        <div class="bd-card plain" style="padding:16px 20px">
          ${[
            ["Header · 64px", "Mono kicker “Task · T-014”, live status badge, copy-link icon and close button. On mobile it becomes a 56px bar with a back chevron."],
            ["Title field", "Fraunces 25/31 inside a white input with a 12px radius. It is an editable field with a visible border — not a heading — so people know they can type."],
            ["Meta grid · 2 × 2", "Status, Priority, Assignee, Due date. Each is a 40px select; the assignee lock and the due-date “Today / Overdue” badge sit inside the field."],
            ["Description", "Optional textarea, 86px tall, 15/22. Empty state shows “Add context a teammate will need”."],
            ["Activity log", "Newest first. Icon bubble per action type (created, assigned, priority, moved, due date) with actor names in ink-900 and mono timestamps. “Show older entries” appears past five."],
            ["Sticky footer", "Owner / creator: red-soft “Move to Trash” on the left; Discard + Save changes on the right. Assignee: creator credit instead of Trash. Read-only: no footer actions at all, just the explanation note."]
          ]
            .map(([t, d], i) => `<div class="anno-item"><span class="n">${i + 1}</span><div><div class="at">${t}</div><div class="ad">${d}</div></div></div>`)
            .join("")}
        </div>
        <div class="bd-grid c3 g12">
          <div class="bd-card" style="padding:14px"><div class="bd-cap" style="color:var(--persimmon-700)">Owner · creator</div><div class="bd-h3" style="margin-top:6px">Full control</div><p class="bd-p" style="margin-top:5px">Every field editable, assignee changeable, Move to Trash available.</p></div>
          <div class="bd-card" style="padding:14px"><div class="bd-cap" style="color:var(--persimmon-700)">Assignee</div><div class="bd-h3" style="margin-top:6px">Edit, keep owner</div><p class="bd-p" style="margin-top:5px">Edits status, priority, due date, title and description. Assignee is locked; no Trash button. Footer credits the creator.</p></div>
          <div class="bd-card" style="padding:14px"><div class="bd-cap" style="color:var(--persimmon-700)">Other member</div><div class="bd-h3" style="margin-top:6px">Read-only</div><p class="bd-p" style="margin-top:5px">Facts grid instead of inputs, plain description, full activity log, and a note explaining who can edit. No Save or Trash.</p></div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "02",
    "Dialogs",
    "Centered over a 62% ink scrim, 460–600px wide. Destructive dialogs name the object, state the consequence, and put the verb on the button.",
    `<div class="bd-grid c3 g16">
      <div>
        <div class="bd-cap" style="margin-bottom:8px">Confirm · move to Trash</div>
        <div class="spec-box tint" style="position:relative;height:392px;padding:0;overflow:hidden">
          ${dlg({
            iconName: "trash",
            tone: "",
            kicker: "Delete task",
            title: "Move this task to Trash?",
            body: `<b>“Review homepage wireframes before the client call”</b> will disappear from the board for everyone in Studio North. You can restore it from Trash at any time.`,
            foot: `${btn("Cancel", { v: "secondary" })}${btn("Move to Trash", { v: "danger", ic: "trash" })}`
          })}
        </div>
      </div>
      <div>
        <div class="bd-cap" style="margin-bottom:8px">Confirm · permanent delete</div>
        <div class="spec-box tint" style="position:relative;height:392px;padding:0;overflow:hidden">
          ${dlg({
            iconName: "alert-triangle",
            tone: "",
            kicker: "Permanent delete",
            title: "Delete permanently?",
            body: `This will permanently delete <b>“Book the studio for the quarterly planning offsite”</b> and its entire activity history. <b>This can't be undone.</b>`,
            foot: `${btn("Cancel", { v: "secondary" })}${btn("Delete permanently", { v: "danger", ic: "trash" })}`
          })}
        </div>
      </div>
      <div>
        <div class="bd-cap" style="margin-bottom:8px">Invite teammate · owner only</div>
        <div class="spec-box tint" style="position:relative;height:392px;padding:0;overflow:hidden">
          <div class="dialog-wrap"><div class="dialog" style="width:430px;padding:22px 22px 18px">
            <div class="flex items-start justify-between gap-4"><div class="dialog-icon accent" style="margin-bottom:0">${icon("mail", 21, 1.9)}</div>${ibtn("x", { title: "Close" })}</div>
            <div class="kicker" style="margin-top:14px">Members</div>
            <h3 class="dialog-title" style="margin-top:6px">Invite a teammate</h3>
            <div class="dialog-body">We'll email them a single-use link to join Studio North. It expires in 7 days and only works with the address you enter.</div>
            <div class="field" style="margin-top:14px"><div class="label">Email address</div><div class="input focus"><span class="lead">${icon("mail", 16, 1.9)}</span><span class="val">nina@studionorth.co</span></div></div>
            <div class="dialog-foot" style="margin-top:16px">${btn("Cancel", { v: "secondary" })}${btn("Send invitation", { v: "primary", ic: "send" })}</div>
          </div></div>
        </div>
      </div>
    </div>
    <div class="bd-grid c4 g12" style="margin-top:14px">
      ${[
        ["Title is a question", "“Move this task to Trash?” · “Delete permanently?” A question makes the decision explicit."],
        ["Consequence in plain words", "Say who is affected and whether it can be undone. Never “Are you sure?”."],
        ["Verb on the button", "“Move to Trash”, “Delete permanently”, “Send invitation” — not “OK” or “Yes”."],
        ["Cancel is the quiet option", "Secondary style, left of the action; Esc and scrim click also cancel. Focus starts on Cancel for destructive dialogs."]
      ]
        .map(([t, d]) => `<div class="bd-card" style="padding:13px 14px"><div class="bd-h3" style="font-size:13.5px">${t}</div><p class="bd-p" style="margin-top:4px">${d}</p></div>`)
        .join("")}
    </div>`
  )}

  ${sec(
    "03",
    "Menus, popovers &amp; toasts",
    "Light surfaces that float: paper-50 fill, shadow-pop, 12–16px radius. Toasts sit bottom-center on desktop, bottom above the nav on mobile, and dismiss after 5 seconds.",
    `<div class="bd-split g20">
      <div class="bd-card plain" style="padding:20px 22px">
        <div class="bd-cap" style="margin-bottom:12px">Quick add popover · 404px</div>
        <div style="position:relative;height:292px">
          <div class="popover qa-pop" style="left:0;top:0">
            <div class="kicker" style="color:var(--persimmon-700)">Quick add</div>
            <h3 class="display t-d5" style="margin:4px 0 10px">Add a task</h3>
            <div class="field">
              <div class="label">Title</div>
              <div class="input focus"><span class="val">Print the new business cards for the studio</span></div>
              <div class="helper">Keep it short. Everyone in Studio North will see it right away.</div>
            </div>
            <div class="qa-selects" style="margin-top:10px">
              <div class="select"><span class="val">${badgeStatus("todo", "en")}</span><span class="chev">${icon("chevron-down", 14, 2)}</span></div>
              <div class="select"><span class="val">${badgePriority("medium", "en")}</span><span class="chev">${icon("chevron-down", 14, 2)}</span></div>
              <div class="select"><span class="val">${avatar(null, "xs")}<span>Unassigned</span></span><span class="chev">${icon("chevron-down", 14, 2)}</span></div>
            </div>
            <div class="flex items-center justify-between" style="margin-top:12px">
              <span class="kicker" style="letter-spacing:.06em">Press ↵ to add</span>
              <div class="flex items-center gap-2">${btn("Cancel", { v: "ghost", s: "sm" })}${btn("Add task", { v: "primary", s: "sm", ic: "plus" })}</div>
            </div>
          </div>
        </div>
        <p class="bd-p">Opens from “New task” (desktop) with the title focused. Enter creates; Shift+Enter is ignored; Esc closes. On mobile it becomes the quick add sheet with 46px fields.</p>
      </div>
      <div class="bd-stack">
        <div class="bd-card plain" style="padding:18px 20px">
          <div class="bd-cap" style="margin-bottom:12px">Toasts</div>
          <div class="bd-stack" style="gap:10px">
            ${toast({ html: `<b>Task created.</b> <span class="tx2">T-019 was added to To do.</span>`, action: "View" })}
            ${toast({ tone: "info", ic: "rotate-ccw", html: `<b>Moved to Trash.</b> <span class="tx2">“Review homepage wireframes…”</span>`, action: "Undo" })}
            ${toast({ tone: "danger", ic: "alert-triangle", html: `<b>Couldn't save changes.</b> <span class="tx2">Check your connection and try again.</span>`, action: "Retry" })}
          </div>
        </div>
        <div class="bd-card" style="padding:16px 18px">
          <div class="bd-cap">Toasts rules</div>
          <ul class="bd-p" style="margin:8px 0 0;padding-left:18px;line-height:23px">
            <li>One line: what happened + the object. Optional single action (“Undo”, “View”, “Retry”).</li>
            <li>ink-950 surface, paper-50 text, persimmon-400 for the action.</li>
            <li>Never used for form validation — errors stay beside the field.</li>
          </ul>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "04",
    "Banners, states &amp; feedback",
    "Every list has four honest states: loading (skeleton), empty, filtered-empty, and error. Banners appear at the top of the content they describe.",
    `<div class="bd-grid c4 g16">
      <div class="bd-card plain">
        <div class="bd-cap" style="margin-bottom:10px">Banners</div>
        <div class="bd-stack" style="gap:8px">
          <div class="banner warn">${icon("alert-triangle", 15, 2)}Only the owner can view Trash.</div>
          <div class="banner danger">${icon("alert-circle", 15, 2)}You don't have permission to edit this task.</div>
          <div class="banner info">${icon("info", 15, 2)}Realtime reconnects automatically.</div>
          <div class="banner success">${icon("check-circle", 15, 2)}Invitation sent to nina@studionorth.co.</div>
        </div>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap" style="margin-bottom:10px">Read-only &amp; locked</div>
        <div class="bd-stack" style="gap:10px">
          <div class="ro-note">${icon("eye", 16, 1.9)}<span><b style="color:var(--ink-900)">Read-only for you.</b> Only the owner, the task's creator, or its assignee can change it.</span></div>
          <div class="d-assignee-lock">${avatar("dimas", "xs")}<span>Dimas Putra</span><span class="lock">${icon("lock", 14, 2)}</span></div>
          <div class="helper">Only the owner or creator can change the assignee.</div>
          <div class="field"><div class="label">Email</div><div class="input locked"><span class="val">maya@studionorth.co</span><span class="trail">${icon("lock", 14, 2)}</span></div></div>
        </div>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap" style="margin-bottom:10px">Loading skeleton</div>
        <div class="sk-card" style="box-shadow:none">
          <div class="flex items-center justify-between"><span class="sk" style="width:72px;height:22px;border-radius:999px"></span><span class="sk" style="width:58px;height:14px"></span></div>
          <div class="sk" style="height:12px;width:86%;margin-top:14px"></div>
          <div class="sk" style="height:12px;width:58%;margin-top:8px"></div>
          <div class="flex items-center justify-between" style="margin-top:16px;padding-top:10px;border-top:1px dashed var(--paper-200)"><span class="flex items-center gap-2"><span class="sk" style="width:22px;height:22px;border-radius:999px"></span><span class="sk" style="width:78px;height:10px"></span></span><span class="sk" style="width:34px;height:10px"></span></div>
        </div>
        <div class="bd-row" style="margin-top:12px;gap:8px"><span class="spinner" style="width:13px;height:13px;color:var(--ink-500);border-width:1.5px"></span><span class="mono-s" style="color:var(--ink-500)">Loading tasks…</span></div>
        <p class="bd-p" style="margin-top:10px">Skeletons mirror the card layout. Never show a spinner on an empty canvas.</p>
      </div>
      <div class="bd-card plain">
        <div class="bd-cap" style="margin-bottom:10px">Empty / error tiles</div>
        <div class="flex flex-col items-center" style="text-align:center;padding:12px 6px 8px">
          <span class="tile accent lg" style="border-radius:16px">${icon("inbox", 24, 1.7)}</span>
          <div class="kicker" style="margin-top:12px">A fresh workspace</div>
          <div class="display t-d5" style="margin-top:6px;font-size:19px;line-height:24px">A clear desk. Let's put the first task on it.</div>
          <div style="margin-top:12px">${btn("Create your first task", { v: "primary", s: "sm", ic: "plus" })}</div>
        </div>
        <div class="divider" style="margin:14px 0"></div>
        <div class="flex flex-col items-center" style="text-align:center;padding:8px 6px 4px">
          <span class="tile danger" style="width:44px;height:44px;border-radius:14px">${icon("alert-triangle", 21, 1.8)}</span>
          <div class="h2" style="margin-top:10px">We couldn't load your board.</div>
          <p class="bd-p" style="margin-top:5px">Your tasks are safe. Check your connection and try again.</p>
          <div style="margin-top:10px">${btn("Try again", { v: "primary", s: "sm", ic: "refresh" })}</div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "05",
    "Mobile sheets",
    "Below 768px, pickers and quick add rise from the bottom as 22px-radius sheets over a scrim. Grab handle 38×4, title in Fraunces 24, options 44px.",
    `<div class="bd-grid c3 g20">
      <div class="bd-card tint" style="position:relative;height:390px;padding:0;overflow:hidden;border-radius:16px">
        <div class="scrim" style="background:rgba(21,19,16,.48);border-radius:16px"></div>
        <div class="sheet" style="border-radius:22px 22px 16px 16px;padding:10px 18px 18px">
          <div class="sheet-handle"></div>
          <h3 class="m-sheet-title">New task</h3>
          <p class="bd-p" style="margin-top:4px">Capture it now. You can add details later.</p>
          <div class="field" style="margin-top:12px"><div class="m-label-float">Title</div><div class="input m-input-48 focus"><span class="val">Print the new business cards</span></div></div>
          <div class="m-chip-row" style="margin-top:10px"><span class="m-chip">${badgeStatus("todo", "en")}</span><span class="m-chip">${badgePriority("medium", "en")}</span><span class="m-chip">${icon("user", 14, 2)}Unassigned</span></div>
          <div style="margin-top:12px">${btn("Add task", { v: "primary", s: "lg", block: true, ic: "plus" })}</div>
        </div>
      </div>
      <div class="bd-card tint" style="position:relative;height:390px;padding:0;overflow:hidden;border-radius:16px">
        <div class="scrim" style="background:rgba(21,19,16,.48);border-radius:16px"></div>
        <div class="sheet" style="border-radius:22px 22px 16px 16px;padding:10px 18px 18px">
          <div class="sheet-handle"></div>
          <h3 class="m-sheet-title">Status</h3>
          <div style="margin-top:10px">
            <div class="sheet-opt"><span class="sdot todo"></span><div><div class="ot">To do</div><div class="os">Not started yet</div></div></div>
            <div class="sheet-opt on"><span class="sdot progress"></span><div><div class="ot">In progress</div><div class="os">Someone is working on it</div></div><span class="chk">${icon("check", 18, 2.4)}</span></div>
            <div class="sheet-opt"><span class="sdot done"></span><div><div class="ot">Done</div><div class="os">Work is complete</div></div></div>
          </div>
        </div>
      </div>
      <div class="bd-card tint" style="position:relative;height:390px;padding:0;overflow:hidden;border-radius:16px">
        <div class="scrim" style="background:rgba(21,19,16,.48);border-radius:16px"></div>
        <div class="sheet" style="border-radius:22px 22px 16px 16px;padding:10px 18px 18px">
          <div class="sheet-handle"></div>
          <h3 class="m-sheet-title">Filters</h3>
          <div class="m-section-label">Quick filters</div>
          <div class="m-chip-row"><span class="m-chip on">${icon("user", 14, 2)}Assigned to me</span><span class="m-chip">Created by me</span><span class="m-chip on">${icon("clock", 14, 2)}Overdue</span><span class="m-chip">Due today</span></div>
          <div class="m-section-label">Priority</div>
          <div class="m-chip-row"><span class="m-chip on">High</span><span class="m-chip">Medium</span><span class="m-chip">Low</span></div>
          <div class="flex items-center justify-between" style="margin-top:16px"><span class="btn ghost sm">Clear all</span>${btn("Show 3 tasks", { v: "primary", s: "sm" })}</div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "06",
    "Motion",
    "Fast, linear-feeling ease-out. Nothing bounces, nothing loops. Animation only explains where a surface came from.",
    `<div class="bd-grid c4 g12">
      ${[
        ["120ms", "Colour &amp; opacity", "Button hover, chip toggle, focus ring. cubic-bezier(0.2, 0, 0, 1)"],
        ["160ms", "Menus &amp; popovers", "Fade + 4px rise from the anchor edge."],
        ["220ms", "Drawer &amp; sheets", "Slide from the right (desktop) or bottom (mobile), 8px fade on the scrim."],
        ["280ms", "Dialogs", "Fade + 0.98 → 1 scale. Exit at 160ms. Reduced motion: fade only, no travel."]
      ]
        .map(([ms, t, d]) => `<div class="bd-card" style="padding:14px 16px"><div class="display t-d4" style="font-size:24px;line-height:28px">${ms}</div><div class="bd-h3" style="margin-top:6px;font-size:13.5px">${t}</div><p class="bd-p" style="margin-top:4px">${d}</p></div>`)
        .join("")}
    </div>`
  )}
  `;
  return sheet({
    id: "C-03",
    slug: "c03-overlays-states",
    title: "C-03 · Overlays, feedback & states",
    group: "component",
    kicker: "01 — Components · Overlays & feedback",
    heading: `Drawers, dialogs, toasts — and the <em>quiet</em> states.`,
    lede: "Everything that floats above the board, how it behaves, and the feedback patterns that keep people oriented: banners, lock notes, skeletons, empty and error tiles, mobile sheets and motion timings.",
    body
  });
}

/* ==========================================================================
   C-04 · Design → code handoff
   ========================================================================== */
function c04() {
  const componentRows = [
    ["Button", "shadcn <code>Button</code>", "variants: primary (persimmon-600), secondary, ghost, danger (red-600), dangerSoft (red-100/red-700), onDark; sizes sm / default / lg / icon", "Radius 10 (12 at lg); label 600; one primary per view."],
    ["Input · Textarea", "shadcn <code>Input</code>, <code>Textarea</code>", "states: default, focus, error, disabled, locked; heights 40 / 46 mobile", "Label above always; helper or error text below; never placeholder-as-label."],
    ["Select", "shadcn <code>Select</code>", "status, priority, assignee, due date; <code>locked</code> variant for assignees", "Trigger mirrors the Input shell; menu items 34 / 44px with check on current."],
    ["DropdownMenu", "shadcn <code>DropdownMenu</code>", "row actions, member actions, assignee &amp; status pickers", "shadow-pop, 12px radius, 6px padding; danger items red-700."],
    ["Dialog", "shadcn <code>Dialog</code>", "size 460 (confirm) / 600 (create task); destructive header icon", "Scrim ink-950/62%; focus trap; Esc closes; title is the accessible name."],
    ["Sheet · Drawer", "shadcn <code>Sheet</code>", "task detail 560 / 480 / full-screen; mobile bottom sheets for pickers and quick add", "Sticky header and footer; body scroll only; scrim click and Esc close."],
    ["Popover", "shadcn <code>Popover</code>", "quick add (404px desktop)", "Anchored to “New task”; Enter submits; becomes a Sheet under 768px."],
    ["Badge", "custom <code>&lt;Badge&gt;</code> (CVA)", "status todo / progress / done; priority low / medium / high; due today / overdue; role accent / neutral; pill-note meta", "Mono 10/600 uppercase, height 22, dot or bars + word."],
    ["Avatar", "shadcn <code>Avatar</code>", "sizes xs 22 … xxl 64; five member colours + unassigned", "Initials fallback only; colour assigned per member id."],
    ["Card", "custom <code>&lt;TaskCard&gt;</code>", "states default / overdue / today / done / selected / compact", "See C-02; <code>data-task-id</code> and <code>data-testid</code> on the root."],
    ["Tabs · Segmented", "shadcn <code>Tabs</code> styled", "scope switch All tasks / My tasks; language EN / ID; settings language", "Track paper-200; active option white 600 with soft shadow."],
    ["Table", "shadcn <code>Table</code>", "list view (desktop) → stacked cards on mobile; members table", "Header mono 10 uppercase on paper-50; rows 60px; hover paper-25."],
    ["Toast", "Sonner (shadcn <code>Sonner</code>)", "success, undo, error with retry; bottom-center, 5s", "ink-950 surface; action in persimmon-400; aria-live polite."],
    ["Skeleton", "shadcn <code>Skeleton</code>", "board loading mirrors cards; list mirrors rows", "paper-200 fill; no shimmer loop; spinner only beside text."]
  ];

  const permRows = [
    ["View active tasks, board, list, search", "yes", "yes", "yes", "yes"],
    ["Create a task", "yes", "yes", "yes", "yes"],
    ["View task detail and its activity log", "yes", "yes", "yes", "yes"],
    ["Edit title, description, status, priority, due date", "yes", "yes", "yes", "no"],
    ["Assign, change, or clear the assignee", "yes", "yes", "lock", "no"],
    ["Move a task to Trash", "yes", "yes", "lock", "no"],
    ["See the assignee / Move to Trash controls", "yes", "yes", "lock", "lock"],
    ["View the Trash page and deleted task activity", "yes", "no", "no", "no"],
    ["Restore a task from Trash", "yes", "no", "no", "no"],
    ["Delete permanently from Trash", "yes", "no", "no", "no"],
    ["See the member directory (name &amp; role)", "yes", "yes", "yes", "yes"],
    ["See other members' email addresses", "yes", "no", "no", "no"],
    ["Invite, resend, or revoke invitations", "yes", "no", "no", "no"],
    ["Remove a member", "yes", "no", "no", "no"],
    ["Rename the workspace", "yes", "no", "no", "no"],
    ["Edit own profile and language", "yes", "yes", "yes", "yes"]
  ];
  const mark = (v) => (v === "yes" ? yes() : v === "lock" ? lock("Locked") : no());

  const i18nRows = [
    ["Board / Papan", "nav.board", "Sidebar and mobile tab"],
    ["In progress / Sedang dikerjakan", "status.in_progress", "Badge, status picker, column header"],
    ["Overdue · 3d / Terlambat · 3 hr", "due.overdue", "Plural / day unit differs — use ICU plural"],
    ["Unassigned / Belum ditugaskan", "task.assignee.unassigned", "Card footer, picker, facts grid"],
    ["Move to Trash / Pindahkan ke Tempat Sampah", "task.action.trash", "Drawer footer, confirm dialog title"],
    ["Delete permanently / Hapus permanen", "trash.action.deleteForever", "Trash row, confirm button"],
    ["Invite member / Undang anggota", "members.action.invite", "Members header, dialog"],
    ["Name your studio's desk. / Beri nama ruang kerja studio Anda.", "onboarding.workspace.title", "Keep the warm tone, not literal word-for-word"]
  ];

  const body = `
  ${sec(
    "01",
    "Tokens → Tailwind",
    "One token file feeds the kit, the docs and the app. Tailwind v4 reads the same custom properties through @theme inline; no second palette is invented in components.",
    `<div class="bd-split g20">
      <div class="codeblock" style="font-size:11px;line-height:18px"><span class="c">/* src/app/globals.css — Tailwind v4 bridge */</span>
<span class="k">@import</span> <span class="s">"tailwindcss"</span>;
<span class="k">@theme</span> inline {
  <span class="f">--color-canvas</span>: var(--bg-canvas);
  <span class="f">--color-surface</span>: var(--bg-surface);
  <span class="f">--color-quiet</span>: var(--bg-quiet);
  <span class="f">--color-ink</span>: var(--text-primary);
  <span class="f">--color-muted</span>: var(--text-muted);
  <span class="f">--color-accent</span>: var(--brand-persimmon);
  <span class="f">--color-accent-strong</span>: var(--persimmon-600);
  <span class="f">--color-accent-soft</span>: var(--bg-accent-soft);
  <span class="f">--radius-md</span>: 10px; <span class="f">--radius-lg</span>: 14px; <span class="f">--radius-xl</span>: 20px;
  <span class="f">--font-display</span>: <span class="s">"Fraunces", Georgia, serif</span>;
  <span class="f">--font-sans</span>: <span class="s">"Geist", system-ui, sans-serif</span>;
  <span class="f">--font-mono</span>: <span class="s">"Geist Mono", Consolas, monospace</span>;
  <span class="f">--shadow-card</span>: var(--shadow-card);
  <span class="f">--shadow-raised</span>: var(--shadow-raised);
}</div>
      <div class="bd-card plain">
        <div class="bd-cap">Rules for implementation</div>
        <ul class="bd-p" style="margin:10px 0 0;padding-left:18px;line-height:24px">
          <li>Copy <code class="code">design/kit/tokens.css</code> values into <code class="code">globals.css</code> as CSS variables first; it is the single source. Primitive ramps are never referenced in JSX.</li>
          <li>Fonts load through <code class="code">next/font/local</code> from the same woff2 files in <code class="code">design/kit/fonts/</code> (Fraunces variable + italic, Geist, Geist Mono) — no runtime Google Fonts request.</li>
          <li>Customise shadcn components once under <code class="code">src/components/ui/</code>; feature components compose them and never restyle with raw hex values.</li>
          <li>Persimmon-500 is the brand mark only. Buttons use <code class="code">bg-accent-strong</code> (persimmon-600) so white labels pass 4.91:1.</li>
          <li>Status, priority and due signals are small components with tests — never inline colour logic in pages.</li>
        </ul>
      </div>
    </div>`
  )}

  ${sec(
    "02",
    "Component map",
    "Each specimen on 01 — Components becomes exactly one component. Variants are CVA props; state is data, not a class name.",
    `<table class="bd-table">
      <tr><th style="width:150px">Specimen</th><th style="width:210px">Base</th><th style="width:420px">Taskflow variants</th><th>Notes</th></tr>
      ${componentRows.map(([a, b, c, d]) => `<tr><td><b>${a}</b></td><td>${b}</td><td>${c}</td><td>${d}</td></tr>`).join("")}
    </table>`
  )}

  ${sec(
    "03",
    "Permission matrix",
    "Mirrors docs/permissions.md. The UI hides or locks controls as a courtesy; the server (RPC SECURITY DEFINER) and RLS re-check every call. Locked = the control is visible but disabled with an explanation.",
    `<table class="bd-table">
      <tr><th>Action</th><th style="width:110px">Owner</th><th style="width:150px">Member · creator</th><th style="width:160px">Member · assignee</th><th style="width:150px">Other member</th></tr>
      ${permRows.map(([a, ...v]) => `<tr><td>${a}</td>${v.map((x) => `<td>${mark(x)}</td>`).join("")}</tr>`).join("")}
    </table>
    <div class="bd-grid c3 g12" style="margin-top:14px">
      <div class="bd-card" style="padding:13px 14px"><div class="bd-h3" style="font-size:13.5px">Idea behind the locks</div><p class="bd-p" style="margin-top:4px">An assignee can shape the work but cannot hand it away or erase it. A creator keeps ownership even after unassigning themselves.</p></div>
      <div class="bd-card" style="padding:13px 14px"><div class="bd-h3" style="font-size:13.5px">How it looks</div><p class="bd-p" style="margin-top:4px">D12: assignee locked field, no Trash button. D13: read-only facts grid and explanation note. D26: members table without email or actions.</p></div>
      <div class="bd-card" style="padding:13px 14px"><div class="bd-h3" style="font-size:13.5px">When permission changes mid-edit</div><p class="bd-p" style="margin-top:4px">Mutation is rejected, the drawer refetches, the error maps to i18n (<code class="code">error.forbidden</code>) and the user sees the current truth.</p></div>
    </div>`
  )}

  ${sec(
    "04",
    "Bilingual copy (EN / ID)",
    "English is the default; Indonesian is one switch away in the sidebar, on auth screens and in Settings. Every visible string lives in next-intl messages — including aria-labels and toasts.",
    `<div class="bd-split g20">
      <div class="bd-card plain">
        <div class="bd-cap">Examples · key namespaces</div>
        <table class="bd-table" style="margin-top:12px">
          <tr><th style="width:300px">EN / ID</th><th style="width:200px">Key</th><th>Where</th></tr>
          ${i18nRows.map(([a, b, c]) => `<tr><td><b>${a}</b></td><td><code>${b}</code></td><td>${c}</td></tr>`).join("")}
        </table>
      </div>
      <div class="bd-stack">
        <div class="bd-card">
          <div class="bd-cap">Rules</div>
          <ul class="bd-p" style="margin:8px 0 0;padding-left:18px;line-height:23px">
            <li>Namespaces: <code class="code">common, auth, onboarding, nav, board, task, status, priority, due, filters, list, trash, members, settings, errors, toasts, a11y</code>.</li>
            <li>Indonesian runs 15–30% longer: allow chips and buttons to grow, never truncate with ellipsis on labels. Truncate titles only.</li>
            <li>Dates via <code class="code">Intl.DateTimeFormat(locale, {"{ weekday: 'short', day: 'numeric', month: 'short' }"})</code>: “Tue, 22 Dec” / “Sel, 22 Des”. Week starts Monday for ID.</li>
            <li>Task IDs, emails, workspace names and member names are user data — never translated. “You” / “Anda” labels are.</li>
            <li>Preference order: profile.locale → localStorage → browser → <code class="code">en</code>. Switching updates <code class="code">&lt;html lang&gt;</code> and date formatting.</li>
          </ul>
        </div>
        <div class="bd-card" style="background:var(--ink-950);border-color:var(--ink-950)">
          <div class="bd-cap" style="color:var(--ink-400)">Error keys → UI</div>
          <div class="bd-grid c2 g12" style="margin-top:10px">
            ${[["error.forbidden", "You don't have permission…"], ["error.network", "Check your connection…"], ["error.validation.email", "Enter a complete email…"], ["error.invite.duplicate", "This email already has a pending invitation."]].map(([k, v]) => `<div><div class="mono-s" style="color:var(--persimmon-400)">${k}</div><div style="font-size:12.5px;line-height:18px;color:var(--ink-300);margin-top:2px">${v}</div></div>`).join("")}
          </div>
        </div>
      </div>
    </div>`
  )}

  ${sec(
    "05",
    "Kit files &amp; regeneration",
    "The HTML kit is a first-class artefact: it produces the captured frames, the interactive prototype, and a living reference the app can be compared against.",
    `<div class="bd-grid c4 g16">
      ${[
        ["design/kit/tokens.css", "Primitive + semantic tokens, spacing, radius, elevation, type and breakpoints. Source for globals.css."],
        ["design/kit/components.css · screens.css · boards.css", "All component styles, screen compositions and board layouts. Fixed-px frames so captures stay deterministic."],
        ["design/data.mjs · ui.mjs · shell.mjs · screens-*.mjs · boards*.mjs", "Sample Studio North content, icons, app shell, 26 desktop frames, 4 tablet + 9 mobile frames, 8 boards."],
        ["design/build.mjs → design/dist/", "Emits one HTML page per frame, the gallery and manifest.json (id, slug, title, group, target size, target Figma page)."],
        ["design/prototype.html", "Click-through prototype: sign in → board → task permissions → invite → Trash → language switch, across desktop and mobile widths."],
        ["docs/design/*", "tokens.md, components.md, screens.md, responsive-i18n-permissions.md, figma-map.md — the written handoff for Stages 2–9."]
      ]
        .map(([f, d]) => `<div class="bd-card" style="padding:15px 16px"><div class="h3" style="font-family:var(--font-mono);font-size:11.5px;line-height:17px;word-break:break-word">${f}</div><p class="bd-p" style="margin-top:7px">${d}</p></div>`)
        .join("")}
    </div>`
  )}
  `;
  return sheet({
    id: "C-04",
    slug: "c04-handoff",
    title: "C-04 · Design → code handoff",
    group: "component",
    kicker: "01 — Components · Handoff",
    heading: `From specimen to <em>shadcn</em> without guessing.`,
    lede: "The bridge to implementation: token wiring, the component → shadcn/ui map, the permission matrix from docs/permissions.md, bilingual copy rules and the kit files that regenerate this design.",
    body
  });
}

export const boardsD = [c03(), c04()];
