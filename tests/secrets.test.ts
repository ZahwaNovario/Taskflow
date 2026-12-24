import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** Guardrails: service-role / email secrets must never appear in client-reachable source. */
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const srcFiles = walk("src");

describe("secret hygiene in src/", () => {
  it("only references server-only secrets from server-only modules", () => {
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      const serverOnly = /^import "server-only";/m.test(content);
      for (const secret of ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_DB_PASSWORD", "RESEND_API_KEY", "INVITE_EMAIL_FROM"]) {
        if (content.includes(secret)) expect(serverOnly, `${file} references ${secret} without server-only`).toBe(true);
      }
    }
  });

  it("only exposes the Supabase URL and publishable key through NEXT_PUBLIC_*", () => {
    const publicVars = new Set<string>();
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      for (const match of content.matchAll(/NEXT_PUBLIC_[A-Z0-9_]+/g)) publicVars.add(match[0]);
    }
    expect([...publicVars].sort()).toEqual([
      "NEXT_PUBLIC_APP_URL",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "NEXT_PUBLIC_SUPABASE_URL",
    ]);
  });

  it("does not use raw HTML injection in components", () => {
    for (const file of srcFiles.filter((f) => f.endsWith(".tsx"))) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, file).not.toContain("dangerouslySetInnerHTML");
      expect(content, file).not.toMatch(/\beval\(/);
    }
  });

  it("keeps server-only libraries out of client components", () => {
    const clientFiles = srcFiles.filter((f) => fs.readFileSync(f, "utf8").startsWith('"use client"'));
    for (const file of clientFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, file).not.toContain('from "@/lib/supabase/server"');
      expect(content, file).not.toContain('from "server-only"');
      expect(content, file).not.toContain('from "@/lib/email"');
    }
  });
});
