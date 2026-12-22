// Taskflow design kit — sample workspace content (Studio North, 22 Dec 2026).
// All names, tasks, and activity entries are original sample copy for the Stage 1 design.

export const TODAY = "2026-12-22";
export const WORKSPACE = "Studio North";

export const members = {
  raka: { key: "raka", name: "Raka Wijaya", role: "owner", email: "raka@studionorth.co", initials: "RW", av: "av-rw" },
  maya: { key: "maya", name: "Maya Kusuma", role: "member", email: "maya@studionorth.co", initials: "MK", av: "av-mk" },
  dimas: { key: "dimas", name: "Dimas Putra", role: "member", email: "dimas@studionorth.co", initials: "DP", av: "av-dp" },
  sari: { key: "sari", name: "Sari Wulandari", role: "member", email: "sari@studionorth.co", initials: "SW", av: "av-sw" },
  theo: { key: "theo", name: "Theo Hartanto", role: "member", email: "theo@studionorth.co", initials: "TH", av: "av-th" }
};
export const memberKeys = ["raka", "maya", "dimas", "sari", "theo"];
export const memberList = memberKeys.map((k) => members[k]);

export const pendingInvite = { email: "nina@studionorth.co", invitedBy: "raka", sent: "2 days ago", expires: "Fri, 25 Dec 2026", expiresIn: "in 5 days" };

export const tasks = [
  {
    id: "T-014",
    title: "Review homepage wireframes before the client call",
    desc: "Check the new hero, pricing table, and contact flow against Raka's notes from Thursday. Leave comments in Figma before the 14:00 call with Kawi Coffee.",
    status: "in_progress",
    priority: "high",
    assignee: "dimas",
    due: "2026-12-22",
    createdBy: "raka",
    updated: "2h ago"
  },
  {
    id: "T-013",
    title: "Draft brand voice guidelines for the studio site",
    desc: "Capture how Studio North sounds in three contexts: client emails, proposals, and social captions. One page is enough.",
    status: "todo",
    priority: "high",
    assignee: null,
    due: "2026-12-19",
    createdBy: "raka",
    updated: "Yesterday"
  },
  {
    id: "T-015",
    title: "Refine the mobile checkout flow",
    desc: "Trim the checkout to two steps and make the delivery estimate visible before payment.",
    status: "in_progress",
    priority: "medium",
    assignee: "maya",
    due: "2026-12-23",
    createdBy: "maya",
    updated: "4h ago"
  },
  {
    id: "T-016",
    title: "Collect print quotes for the exposure postcards",
    desc: "Compare three local printers on paper stock, finish, and turnaround for 250 postcards.",
    status: "todo",
    priority: "medium",
    assignee: "sari",
    due: "2026-12-24",
    createdBy: "maya",
    updated: "Yesterday"
  },
  {
    id: "T-017",
    title: "Export product photography for the holiday campaign",
    desc: "Pick the 12 strongest frames, color-match them against the brand palette, and export web + print sets.",
    status: "in_progress",
    priority: "medium",
    assignee: "sari",
    due: "2026-12-28",
    createdBy: "sari",
    updated: "Mon"
  },
  {
    id: "T-018",
    title: "Outline the case study for the Kawi Coffee rebrand",
    desc: "A short narrative on the rebrand: the brief, the mark, and what changed in the packaging.",
    status: "todo",
    priority: "low",
    assignee: null,
    due: null,
    createdBy: "raka",
    updated: "Mon"
  },
  {
    id: "T-012",
    title: "Send the revised invoice to the Kawi Coffee team",
    desc: "Updated hours and the print fee from the November revision.",
    status: "done",
    priority: "medium",
    assignee: "theo",
    due: "2026-12-17",
    createdBy: "maya",
    updated: "Mon"
  },
  {
    id: "T-011",
    title: "Set up the shared asset folder for Studio North",
    desc: "Folders for brand, photography, and client handoffs, with clear naming.",
    status: "done",
    priority: "low",
    assignee: "raka",
    due: "2026-12-18",
    createdBy: "raka",
    updated: "Fri"
  }
];

export const taskById = (id) => tasks.find((t) => t.id === id);

export const statusMeta = {
  todo: { key: "todo", label: { en: "To do", id: "Belum dikerjakan" }, short: { en: "To do", id: "Belum" } },
  in_progress: { key: "in_progress", label: { en: "In progress", id: "Sedang dikerjakan" }, short: { en: "In progress", id: "Dikerjakan" } },
  done: { key: "done", label: { en: "Done", id: "Selesai" }, short: { en: "Done", id: "Selesai" } }
};
export const priorityMeta = {
  low: { label: { en: "Low", id: "Rendah" } },
  medium: { label: { en: "Medium", id: "Sedang" } },
  high: { label: { en: "High", id: "Tinggi" } }
};
export const statusOrder = ["todo", "in_progress", "done"];

const EN_WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ID_WD = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const EN_MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ID_MO = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function toUTC(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function fmtDate(iso, lang = "en", withYear = false) {
  if (!iso) return "";
  const dt = toUTC(iso);
  const wd = (lang === "id" ? ID_WD : EN_WD)[dt.getUTCDay()];
  const mo = (lang === "id" ? ID_MO : EN_MO)[dt.getUTCMonth()];
  const base = `${wd}, ${dt.getUTCDate()} ${mo}`;
  return withYear ? `${base} ${dt.getUTCFullYear()}` : base;
}
export function daysDiff(iso) {
  return Math.round((toUTC(iso) - toUTC(TODAY)) / 86400000);
}
export function dueInfo(task, lang = "en") {
  if (!task.due) return null;
  const diff = daysDiff(task.due); // negative = past
  if (task.status !== "done" && diff < 0) {
    return { kind: "overdue", days: Math.abs(diff), label: lang === "id" ? `Terlambat · ${Math.abs(diff)} hr` : `Overdue · ${Math.abs(diff)}d`, date: fmtDate(task.due, lang) };
  }
  if (task.status !== "done" && diff === 0) {
    return { kind: "today", label: lang === "id" ? "Hari ini" : "Due today", date: fmtDate(task.due, lang) };
  }
  return { kind: "normal", label: fmtDate(task.due, lang), date: fmtDate(task.due, lang) };
}

// Activity log (newest first) for the task drawer frames. Values are localized HTML in English.
export const activity = {
  "T-014": [
    { ic: "calendar", tone: "", html: "<b>Dimas Putra</b> changed the due date from <b>Mon, 21 Dec</b> to <b>Tue, 22 Dec</b>", when: "Yesterday · 16:43" },
    { ic: "columns", tone: "blue", html: "<b>Dimas Putra</b> moved this task from <b>To do</b> to <b>In progress</b>", when: "Yesterday · 16:42" },
    { ic: "flag", tone: "", html: "<b>Raka Wijaya</b> set the priority to <b>High</b>", when: "20 Dec · 09:15" },
    { ic: "user", tone: "accent", html: "<b>Raka Wijaya</b> assigned this task to <b>Dimas Putra</b>", when: "20 Dec · 09:14" },
    { ic: "plus", tone: "green", html: "<b>Raka Wijaya</b> created this task", when: "20 Dec · 09:12" }
  ],
  "T-013": [
    { ic: "flag", tone: "", html: "<b>Raka Wijaya</b> set the priority to <b>High</b>", when: "20 Dec · 11:20" },
    { ic: "plus", tone: "green", html: "<b>Raka Wijaya</b> created this task", when: "20 Dec · 11:18" }
  ],
  "T-015": [
    { ic: "columns", tone: "blue", html: "<b>Maya Kusuma</b> moved this task from <b>To do</b> to <b>In progress</b>", when: "Today · 08:05" },
    { ic: "plus", tone: "green", html: "<b>Maya Kusuma</b> created this task", when: "Yesterday · 15:20" }
  ]
};
export function activityFor(id) {
  return activity[id] || [
    { ic: "plus", tone: "green", html: "<b>Raka Wijaya</b> created this task", when: "20 Dec · 09:12" },
    { ic: "flag", tone: "", html: "<b>Raka Wijaya</b> set the priority to <b>Medium</b>", when: "20 Dec · 09:13" }
  ];
}

export const trashItems = [
  { id: "T-009", title: "Book the studio for the quarterly planning offsite", deletedBy: "maya", when: { en: "2 hours ago", id: "2 jam lalu" }, date: { en: "Tue, 22 Dec · 09:12", id: "Sel, 22 Des · 09.12" } },
  { id: "T-008", title: "Pull the old pricing sheet from the website", deletedBy: "raka", when: { en: "Yesterday", id: "Kemarin" }, date: { en: "Mon, 21 Dec · 11:02", id: "Sen, 21 Des · 11.02" } }
];

// Shared bilingual UI copy. Keys are grouped by surface; `{n}` templates are functions.
export const copy = {
  en: {
    "nav.workspace": "Workspace", "nav.manage": "Manage", "nav.team": "Team",
    "nav.board": "Board", "nav.list": "List", "nav.my": "My tasks", "nav.members": "Members", "nav.trash": "Trash", "nav.settings": "Settings", "nav.signout": "Sign out",
    "role.owner": "Owner", "role.member": "Member", "lang.label": "Language",
    "ws.meta": "5 members · 8 tasks",
    "board.kicker": "Studio North · Tuesday, 22 December", "board.title": "Board",
    "board.all": "All tasks", "board.mine": "My tasks",
    "qf.assigned": "Assigned to me", "qf.created": "Created by me", "qf.overdue": "Overdue", "qf.today": "Due today",
    "action.newTask": "New task", "action.filters": "Filters", "action.search": "Search tasks…", "action.clear": "Clear",
    "live": "Live",
    "col.todo": "To do", "col.in_progress": "In progress", "col.done": "Done",
    "status.todo": "To do", "status.in_progress": "In progress", "status.done": "Done",
    "priority.low": "Low", "priority.medium": "Medium", "priority.high": "High",
    "card.unassigned": "Unassigned", "card.dueToday": "Due today", "card.overdue": (n) => `Overdue · ${n}d`,
    "list.kicker": "Studio North · Sorted by due date", "list.title": "List",
    "list.tasks": "Tasks", "list.status": "Status", "list.priority": "Priority", "list.assignee": "Assignee", "list.due": "Due date",
    "list.showing": "Showing 8 of 8 active tasks", "list.loadMore": "Load more", "list.sort": "Sort: Due date",
    "trash.kicker": "Studio North · Owner only", "trash.title": "Trash",
    "trash.sub": "Deleted tasks stay here until you restore them or remove them for good. Only the owner can see this page.",
    "trash.restore": "Restore", "trash.delete": "Delete permanently", "trash.deletedBy": "Deleted by", "trash.empty": "Trash is empty.",
    "members.kicker": "Studio North · Team", "members.title": "Members",
    "members.sub": "5 people work here. Invite teammates and decide who keeps access to Studio North.",
    "members.invite": "Invite member", "members.pending": "Pending invitations", "members.colMember": "Member", "members.colRole": "Role", "members.colEmail": "Email", "members.you": "You",
    "settings.kicker": "Studio North · Settings", "settings.title": "Settings",
    "state.noMatch.title": "No tasks match these filters.", "state.noMatch.body": "Try a different quick filter or clear the search to see everything on the board.",
    "state.clearFilters": "Clear filters",
    "time.justNow": "Updated just now"
  },
  id: {
    "nav.workspace": "Ruang kerja", "nav.manage": "Kelola", "nav.team": "Tim",
    "nav.board": "Papan", "nav.list": "Daftar", "nav.my": "Tugas saya", "nav.members": "Anggota", "nav.trash": "Tempat sampah", "nav.settings": "Pengaturan", "nav.signout": "Keluar",
    "role.owner": "Pemilik", "role.member": "Anggota", "lang.label": "Bahasa",
    "ws.meta": "5 anggota · 8 tugas",
    "board.kicker": "Studio North · Selasa, 22 Desember", "board.title": "Papan",
    "board.all": "Semua tugas", "board.mine": "Tugas saya",
    "qf.assigned": "Ditugaskan ke saya", "qf.created": "Saya buat", "qf.overdue": "Terlambat", "qf.today": "Jatuh tempo hari ini",
    "action.newTask": "Tugas baru", "action.filters": "Filter", "action.search": "Cari tugas…", "action.clear": "Hapus",
    "live": "Langsung",
    "col.todo": "Belum dikerjakan", "col.in_progress": "Sedang dikerjakan", "col.done": "Selesai",
    "status.todo": "Belum dikerjakan", "status.in_progress": "Sedang dikerjakan", "status.done": "Selesai",
    "priority.low": "Rendah", "priority.medium": "Sedang", "priority.high": "Tinggi",
    "card.unassigned": "Belum ditugaskan", "card.dueToday": "Jatuh tempo hari ini", "card.overdue": (n) => `Terlambat · ${n} hr`,
    "list.kicker": "Studio North · Diurutkan menurut jatuh tempo", "list.title": "Daftar",
    "list.tasks": "Tugas", "list.status": "Status", "list.priority": "Prioritas", "list.assignee": "Ditugaskan ke", "list.due": "Jatuh tempo",
    "list.showing": "Menampilkan 8 dari 8 tugas aktif", "list.loadMore": "Muat lebih banyak", "list.sort": "Urutkan: Jatuh tempo",
    "trash.kicker": "Studio North · Khusus pemilik", "trash.title": "Tempat sampah",
    "trash.sub": "Tugas yang dihapus tetap di sini sampai Anda memulihkannya atau menghapusnya permanen. Hanya pemilik yang dapat melihat halaman ini.",
    "trash.restore": "Pulihkan", "trash.delete": "Hapus permanen", "trash.deletedBy": "Dihapus oleh", "trash.empty": "Tempat sampah kosong.",
    "members.kicker": "Studio North · Tim", "members.title": "Anggota",
    "members.sub": "Ada 5 orang di sini. Undang rekan tim dan tentukan siapa yang tetap punya akses ke Studio North.",
    "members.invite": "Undang anggota", "members.pending": "Undangan tertunda", "members.colMember": "Anggota", "members.colRole": "Peran", "members.colEmail": "Email", "members.you": "Anda",
    "settings.kicker": "Studio North · Pengaturan", "settings.title": "Pengaturan",
    "state.noMatch.title": "Tidak ada tugas yang cocok dengan filter ini.", "state.noMatch.body": "Coba filter lain atau hapus pencarian untuk melihat semua tugas di papan.",
    "state.clearFilters": "Hapus filter",
    "time.justNow": "Diperbarui baru saja"
  }
};
export function t(lang, key) {
  const v = copy[lang]?.[key] ?? copy.en[key];
  return typeof v === "function" ? v : (v ?? key);
}
export function statusLabel(status, lang, short = false) {
  return short ? statusMeta[status].short[lang] : t(lang, `status.${status}`);
}
export function priorityLabel(priority, lang) {
  return t(lang, `priority.${priority}`);
}

// Derived counts
export function tasksFor(memberKey) {
  return tasks.filter((task) => task.createdBy === memberKey || task.assignee === memberKey);
}
export function authoredCount(memberKey) {
  return tasks.filter((task) => task.createdBy === memberKey).length;
}
export function assignedCount(memberKey) {
  return tasks.filter((task) => task.assignee === memberKey && task.status !== "done").length;
}
export function overdueCount(list = tasks) {
  return list.filter((task) => task.status !== "done" && task.due && daysDiff(task.due) < 0).length;
}
export function dueTodayCount(list = tasks) {
  return list.filter((task) => task.status !== "done" && task.due && daysDiff(task.due) === 0).length;
}

// Permission predicates mirrored from docs/permissions.md (UI-facing helpers only).
export function canEditTask(viewerKey, task) {
  const viewer = members[viewerKey];
  return viewer.role === "owner" || task.createdBy === viewerKey || task.assignee === viewerKey;
}
export function canDeleteTask(viewerKey, task) {
  const viewer = members[viewerKey];
  return viewer.role === "owner" || task.createdBy === viewerKey;
}
export function canChangeAssignee(viewerKey, task) {
  const viewer = members[viewerKey];
  return viewer.role === "owner" || task.createdBy === viewerKey;
}
