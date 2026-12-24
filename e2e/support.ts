import fs from "node:fs";
import path from "node:path";
import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
export const PASSWORD = "taskflow-dev-123";
export const WORKSPACE_NAME = "Studio North";
export const SEED_USERS = {
  owner: "raka@taskflow.dev",
  maya: "maya@taskflow.dev",
  dimas: "dimas@taskflow.dev",
  sari: "sari@taskflow.dev",
  theo: "theo@taskflow.dev",
} as const;

function loadEnv(): Record<string, string> {
  const file = fs.readFileSync(path.resolve(".env.local"), "utf8");
  const out: Record<string, string> = {};
  for (const line of file.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    out[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim();
  }
  return out;
}

const env = loadEnv();
export const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** Calendar day in UTC (the Playwright context uses timezoneId "UTC", matching the server fallback). */
export function todayUtc(offsetDays = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export async function workspaceId(): Promise<string> {
  const { data, error } = await admin.from("workspaces").select("id").eq("name", WORKSPACE_NAME).single();
  if (error || !data) throw new Error(`workspace ${WORKSPACE_NAME} missing: ${error?.message}`);
  return data.id as string;
}

export async function userId(email: string): Promise<string> {
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  const user = data.users.find((item) => item.email === email);
  if (!user) throw new Error(`user ${email} missing`);
  return user.id;
}

export async function deleteAllTasks(): Promise<void> {
  const ws = await workspaceId();
  await admin.from("tasks").delete().eq("workspace_id", ws);
}

export type SeedTaskInput = {
  title: string;
  description?: string;
  status?: "todo" | "in_progress" | "done";
  priority?: "low" | "medium" | "high";
  assignee?: string | null;
  dueDate?: string | null;
  createdBy?: string;
  deletedBy?: string;
  deletedAt?: string;
};

export async function seedTask(input: SeedTaskInput): Promise<string> {
  const ws = await workspaceId();
  const createdBy = await userId(input.createdBy ?? SEED_USERS.owner);
  const row: Record<string, unknown> = {
    workspace_id: ws,
    title: input.title,
    description: input.description ?? "",
    status: input.status ?? "todo",
    priority: input.priority ?? "medium",
    assignee_id: input.assignee ? await userId(input.assignee) : null,
    due_date: input.dueDate ?? null,
    created_by: createdBy,
    updated_by: createdBy,
  };
  if (input.deletedBy) {
    row.deleted_by = await userId(input.deletedBy);
    row.deleted_at = input.deletedAt ?? new Date().toISOString();
  }
  const { data, error } = await admin.from("tasks").insert(row).select("id").single();
  if (error || !data) throw new Error(`seedTask failed: ${error?.message}`);
  return data.id as string;
}

export async function newSession(
  browser: Browser,
  options: { width?: number; height?: number } = {},
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    locale: "en-US",
    timezoneId: "UTC",
    viewport: { width: options.width ?? 1440, height: options.height ?? 900 },
  });
  const page = await context.newPage();
  return { context, page };
}

export async function login(
  page: Page,
  email: string,
  options: { locale?: string; password?: string } = {},
): Promise<void> {
  const locale = options.locale ?? "en";
  await page.goto(`/${locale}/login`);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(options.password ?? PASSWORD);
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"), { timeout: 30_000 });
}

export async function createTempUser(email: string, displayName: string): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error || !data.user) throw new Error(`createTempUser failed: ${error?.message}`);
  return data.user.id;
}

export async function removeTempUser(email: string): Promise<void> {
  await admin.from("workspace_invitations").delete().eq("email", email);
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  for (const user of data.users.filter((item) => item.email === email)) {
    await admin.auth.admin.deleteUser(user.id);
  }
}

export async function setProfileLocale(email: string, locale: "en" | "id"): Promise<void> {
  const id = await userId(email);
  await admin.from("profiles").update({ locale }).eq("id", id);
}

/** Restores the dev workspace to its seed baseline (5 users, no tasks/invitations, en locale). */
export async function resetBaseline(): Promise<void> {
  await deleteAllTasks();
  await admin.from("workspace_invitations").delete().like("email", "e2e-%");
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  for (const user of data.users.filter((item) => item.email?.startsWith("e2e-"))) {
    await admin.from("workspace_invitations").delete().eq("email", user.email);
    await admin.auth.admin.deleteUser(user.id);
  }
  await admin.from("profiles").update({ locale: "en" }).neq("locale", "en");
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}
