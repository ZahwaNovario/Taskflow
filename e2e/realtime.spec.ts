import { expect, test } from "@playwright/test";

import { login, newSession, resetBaseline, SEED_USERS } from "./support";

test.describe("realtime across sessions", () => {
  test.beforeEach(async () => {
    await resetBaseline();
  });

  test.afterAll(async () => {
    await resetBaseline();
  });

  test("a new task from another user appears without reload; an open drawer refreshes with a notice", async ({ browser }) => {
    const stamp = Date.now().toString(36);
    const title = `E2E Realtime ${stamp}`;
    const editedTitle = `${title} edited`;

    const owner = await newSession(browser);
    const maya = await newSession(browser);
    await login(owner.page, SEED_USERS.owner);
    await login(maya.page, SEED_USERS.maya);

    await owner.page.goto("/en/board");
    await maya.page.goto("/en/board");
    await expect(owner.page.getByRole("heading", { level: 1, name: "Board" })).toBeVisible();
    // Give the realtime channel a moment to join with the authenticated token.
    await owner.page.waitForTimeout(2000);

    // Maya creates a task through the full create dialog (the board starts empty).
    await maya.page.getByRole("button", { name: "New task", exact: true }).click();
    const createDialog = maya.page.getByRole("dialog");
    await createDialog.locator("#task-new-title").fill(title);
    await createDialog.locator("#task-new-assignee").selectOption({ label: "Maya Kusuma" });
    await createDialog.getByRole("button", { name: "Create task" }).click();
    await expect(maya.page.getByRole("dialog")).toHaveCount(0);
    await expect(maya.page.getByText(title)).toBeVisible();

    // Raka's board receives the INSERT event and refreshes itself (no page reload).
    const ownerCard = owner.page.locator('main a[href*="/tasks/"]').filter({ hasText: title });
    const navCountBefore = await owner.page.evaluate(() => performance.getEntriesByType("navigation").length);
    await expect(ownerCard).toBeVisible({ timeout: 25_000 });
    const navCountAfter = await owner.page.evaluate(() => performance.getEntriesByType("navigation").length);
    expect(navCountAfter).toBe(navCountBefore);

    // Raka opens the task drawer.
    await ownerCard.click();
    const ownerDrawer = owner.page.locator('aside[role="dialog"]');
    await expect(ownerDrawer.locator("#task-title")).toHaveValue(title, { timeout: 20_000 });

    // Maya edits the title in her own drawer.
    await maya.page.locator('main a[href*="/tasks/"]').filter({ hasText: title }).click();
    const mayaDrawer = maya.page.locator('aside[role="dialog"]');
    await expect(mayaDrawer.locator("#task-title")).toHaveValue(title);
    await mayaDrawer.locator("#task-title").fill(editedTitle);
    await mayaDrawer.getByRole("button", { name: "Save changes" }).click();
    await expect(mayaDrawer.getByRole("status").filter({ hasText: "Changes saved." })).toBeVisible();

    // Raka's open drawer reloads the latest version and shows the conflict notice + activity.
    await expect(ownerDrawer.locator("#task-title")).toHaveValue(editedTitle, { timeout: 25_000 });
    await expect(ownerDrawer.getByRole("status").filter({ hasText: "This task changed in another session" })).toBeVisible();
    await expect(ownerDrawer.getByText(/renamed it from/)).toBeVisible();

    await maya.context.close();
    await owner.context.close();
  });
});
