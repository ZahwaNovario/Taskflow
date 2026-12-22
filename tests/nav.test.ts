import { describe, expect, it } from "vitest";

import { NAV_HREF, WORKSPACE_NAV, mobileNav, teamNav } from "@/lib/nav";

describe("shell navigation rules", () => {
  it("shows Trash to the owner only (docs/permissions.md)", () => {
    expect(teamNav("owner")).toContain("trash");
    expect(teamNav("member")).not.toContain("trash");
    expect(mobileNav("owner")).toContain("trash");
    expect(mobileNav("member")).not.toContain("trash");
  });

  it("keeps the mobile bottom bar at four items", () => {
    expect(mobileNav("owner")).toEqual(["board", "my", "members", "trash"]);
    expect(mobileNav("member")).toEqual(["board", "my", "members", "settings"]);
    expect(WORKSPACE_NAV).toEqual(["board", "list", "my"]);
  });

  it("gives every destination a unique href", () => {
    const hrefs = Object.values(NAV_HREF);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) expect(href.startsWith("/")).toBe(true);
  });
});
