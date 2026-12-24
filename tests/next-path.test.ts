import { describe, expect, it } from "vitest";

import { isLocale, loginHref, safeNextPath } from "@/lib/auth/next-path";

describe("safeNextPath (open redirect guard)", () => {
  it("keeps same-locale internal paths", () => {
    expect(safeNextPath("/en/board", "en", "/en/login")).toBe("/en/board");
    expect(safeNextPath("/en/tasks/123?tab=activity", "en", "/en/login")).toBe("/en/tasks/123?tab=activity");
    expect(safeNextPath("/id/invite/abc", "id", "/id/login")).toBe("/id/invite/abc");
  });

  it("rejects external, protocol-relative, cross-locale, backslash and newline tricks", () => {
    for (const evil of [
      "https://evil.example/en/board",
      "//evil.example/en/board",
      "/\\evil.example/en/board",
      "/en//evil.example",
      "/id/board",
      "javascript:alert(1)",
      "/en/board\nLocation: https://evil.example",
      "/en/board\r\n",
      "",
      null,
      undefined,
      123,
    ]) {
      expect(safeNextPath(evil as never, "en", "/en/login"), String(evil)).toBe("/en/login");
    }
  });

  it("only accepts en/id locales", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("id")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("builds encoded login URLs", () => {
    expect(loginHref("en", "/en/members")).toBe("/en/login?next=%2Fen%2Fmembers");
    expect(loginHref("id", "/id/board")).toBe("/id/login?next=%2Fid%2Fboard");
  });
});
