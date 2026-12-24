import { expect, test } from "@playwright/test";

import {
  admin,
  expectNoHorizontalOverflow,
  login,
  newSession,
  resetBaseline,
  SEED_USERS,
  seedTask,
  setProfileLocale,
  todayUtc,
  userId,
} from "./support";

test.describe("responsive, bilingual and PWA-facing UI", () => {
  test.beforeEach(async () => {
    await resetBaseline();
  });

  test.afterAll(async () => {
    await resetBaseline();
  });

  test("mobile layout: no overflow, bottom nav, FAB quick-add sheet, language switch persists", async ({ browser }) => {
    await seedTask({ title: "E2E Mobile task", description: "Mobile check", status: "todo", priority: "high", dueDate: todayUtc(-3) });
    await seedTask({ title: "E2E Mobile done", status: "done", priority: "low", dueDate: todayUtc(-4) });

    const mobile = await newSession(browser, { width: 390, height: 844 });
    await login(mobile.page, SEED_USERS.owner);
    await mobile.page.goto("/en/board");
    await expect(mobile.page.getByRole("heading", { level: 1, name: "Board" })).toBeVisible();
    await expectNoHorizontalOverflow(mobile.page);

    // Mobile bottom navigation + FAB.
    const bottomNav = mobile.page.locator('nav[aria-label="Primary"]:visible');
    await expect(bottomNav.getByRole("link", { name: "Board" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Trash" })).toBeVisible();
    const fab = mobile.page.locator('button[aria-label="New task"]:visible');
    await expect(fab).toHaveCount(1);
    await fab.click();
    const sheet = mobile.page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Capture it now." })).toBeVisible();
    // Bottom sheet on mobile: touches the bottom edge of the viewport.
    const box = await sheet.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.round((box!.y ?? 0) + box!.height)).toBeGreaterThanOrEqual(840);
    await sheet.getByRole("button", { name: "Cancel" }).click();
    await expect(mobile.page.getByRole("dialog")).toHaveCount(0);

    // Switch to Bahasa Indonesia from the mobile pill; URL, html lang and content change.
    await mobile.page.locator('button[lang="id"]:visible').click();
    await expect(mobile.page).toHaveURL(/\/id\/board$/);
    await expect(mobile.page.locator("html")).toHaveAttribute("lang", "id");
    await expect(mobile.page.getByRole("heading", { level: 1, name: "Papan" })).toBeVisible();
    await expectNoHorizontalOverflow(mobile.page);
    await expect
      .poll(async () => {
        const { data } = await admin.from("profiles").select("locale").eq("id", await userId(SEED_USERS.owner)).single();
        return data?.locale;
      })
      .toBe("id");

    // Reload keeps the chosen language.
    await mobile.page.reload();
    await expect(mobile.page).toHaveURL(/\/id\/board$/);
    await expect(mobile.page.getByRole("heading", { level: 1, name: "Papan" })).toBeVisible();
    await mobile.page.goto("/id/list");
    await expect(mobile.page.getByRole("heading", { level: 1, name: "Daftar" })).toBeVisible();
    await expectNoHorizontalOverflow(mobile.page);
    await mobile.context.close();
  });

  test("sign-in applies the profile language and writes the locale cookie", async ({ browser }) => {
    await setProfileLocale(SEED_USERS.maya, "id");

    // Fresh context: no NEXT_LOCALE cookie, login page is English.
    const page = await newSession(browser);
    await page.page.goto("/en/login");
    await page.page.locator("#email").fill(SEED_USERS.maya);
    await page.page.locator("#password").fill("taskflow-dev-123");
    await page.page.locator('form button[type="submit"]').click();
    await expect(page.page).toHaveURL(/\/id\/board$/);
    await expect(page.page.locator("html")).toHaveAttribute("lang", "id");
    await expect(page.page.getByRole("heading", { level: 1, name: "Papan" })).toBeVisible();
    const cookies = await page.context.cookies();
    expect(cookies.find((cookie) => cookie.name === "NEXT_LOCALE")?.value).toBe("id");
    await page.context.close();
  });
});
