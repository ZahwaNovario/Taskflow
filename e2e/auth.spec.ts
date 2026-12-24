import { expect, test } from "@playwright/test";

import { login, PASSWORD, resetBaseline, SEED_USERS } from "./support";

test.describe("authentication and route protection", () => {
  test.beforeAll(async () => {
    await resetBaseline();
  });

  test("anonymous visitors are redirected to login; wrong password errors; sign in and out work", async ({ page }) => {
    await page.goto("/en/members");
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fmembers/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in to your desk.");

    await page.locator("#email").fill(SEED_USERS.owner);
    await page.locator("#password").fill("definitely-wrong");
    await page.locator('form button[type="submit"]').click();
    await expect(page.locator('p[role="alert"]')).toContainText("don't match");

    await page.locator("#email").fill(SEED_USERS.owner);
    await page.locator("#password").fill(PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/en\/members$/);
    await expect(page.getByRole("heading", { level: 1, name: "Members" })).toBeVisible();

    await page.locator('form button[aria-label="Sign out"]:visible').first().click();
    await expect(page).toHaveURL(/\/en\/login/);
    await expect(page).toHaveTitle(/Sign in/);
  });

  test("members do not see Trash in navigation and are redirected away from /trash", async ({ page }) => {
    await login(page, SEED_USERS.maya);
    await expect(page).toHaveURL(/\/en\/board$/);

    // Desktop sidebar: no Trash entry for members.
    await expect(page.locator('nav a[href="/en/trash"], aside a[href="/en/trash"]')).toHaveCount(0);

    await page.goto("/en/trash");
    await expect(page).toHaveURL(/\/en\/board$/);
    await expect(page.getByRole("heading", { level: 1, name: "Board" })).toBeVisible();
    await expect(page.getByText("Deleted tasks stay here")).toHaveCount(0);
  });

  test("owner sees Trash navigation and the owner-only Empty Trash page", async ({ page }) => {
    await login(page, SEED_USERS.owner);
    await page.locator('aside a[href="/en/trash"]').click();
    await expect(page).toHaveURL(/\/en\/trash$/);
    await expect(page.getByRole("heading", { level: 1, name: "Trash" })).toBeVisible();
    await expect(page.getByText("Trash is empty.")).toBeVisible();
    await expect(page.getByText("Owner only").first()).toBeVisible();
  });
});
