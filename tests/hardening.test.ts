import { describe, expect, it } from "vitest";

import { resolveOrigin } from "@/lib/origin";
import { cleanDisplayText, displayNameSchema, workspaceNameSchema } from "@/lib/validation/auth";

describe("link origin resolution (host header hardening)", () => {
  it("prefers the configured app URL over forwarded headers", () => {
    expect(
      resolveOrigin({
        appUrl: "https://taskflow.example.com/app",
        forwardedHost: "evil.example",
        host: "internal:3000",
        forwardedProto: "https",
      }),
    ).toBe("https://taskflow.example.com");
  });

  it("falls back to safe request headers when no app URL is configured (local dev)", () => {
    expect(resolveOrigin({ host: "localhost:3000" })).toBe("http://localhost:3000");
    expect(resolveOrigin({ forwardedHost: "192.168.1.5:3000", forwardedProto: "http", host: "localhost:3000" })).toBe(
      "http://192.168.1.5:3000",
    );
  });

  it("rejects malformed hosts and invalid configured URLs", () => {
    expect(resolveOrigin({ appUrl: "javascript:alert(1)", host: "evil.example/board" })).toBe("http://localhost:3000");
    expect(resolveOrigin({ host: "evil.example\\@attacker" })).toBe("http://localhost:3000");
    expect(resolveOrigin({})).toBe("http://localhost:3000");
  });
});

describe("display/workspace name sanitisation", () => {
  it("collapses whitespace and removes control characters", () => {
    expect(cleanDisplayText("  Raka \n\t Wijaya  ")).toBe("Raka Wijaya");
    expect(displayNameSchema.parse("Raka\r\nWijaya")).toBe("Raka Wijaya");
    expect(workspaceNameSchema.parse(" Studio\u0000 North ")).toBe("Studio North");
  });

  it("rejects blank names after cleaning", () => {
    expect(displayNameSchema.safeParse(" \n\t ").success).toBe(false);
    expect(workspaceNameSchema.safeParse("\u0000\u0007").success).toBe(false);
  });
});
