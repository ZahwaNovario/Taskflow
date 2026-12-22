export type Role = "owner" | "member";

export type NavKey = "board" | "list" | "my" | "members" | "trash" | "settings";

export const NAV_HREF: Record<NavKey, string> = {
  board: "/board",
  list: "/list",
  my: "/my",
  members: "/members",
  trash: "/trash",
  settings: "/settings",
};

/** Sidebar group 1 — workspace views. */
export const WORKSPACE_NAV: NavKey[] = ["board", "list", "my"];

/** Sidebar group 2 — Trash is owner-only (docs/permissions.md). */
export function teamNav(role: Role): NavKey[] {
  return role === "owner" ? ["members", "trash", "settings"] : ["members", "settings"];
}

/** Mobile bottom bar — four items; owners get Trash, members get Settings. */
export function mobileNav(role: Role): NavKey[] {
  return role === "owner" ? ["board", "my", "members", "trash"] : ["board", "my", "members", "settings"];
}
