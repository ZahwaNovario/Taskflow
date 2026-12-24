import { expect, test } from "@playwright/test";

import {
  admin,
  deleteAllTasks,
  login,
  newSession,
  resetBaseline,
  SEED_USERS,
  seedTask,
  todayUtc,
} from "./support";

test.describe("tasks: views, filters, creation, editing and Trash", () => {
  test.beforeEach(async () => {
    await resetBaseline();
  });

  test.afterAll(async () => {
    await resetBaseline();
  });

  test("board counts, quick chips, filter panel, search, My tasks, list sorting, create dialog and quick add", async ({ page }) => {
    await seedTask({ title: "E2E Overdue draft", description: "Tone guide", status: "todo", priority: "high", dueDate: todayUtc(-3) });
    await seedTask({ title: "E2E Today review", status: "in_progress", priority: "high", assignee: SEED_USERS.maya, dueDate: todayUtc(0) });
    await seedTask({ title: "E2E Future quotes", description: "Kawi prints", status: "todo", priority: "medium", assignee: SEED_USERS.sari, dueDate: todayUtc(2), createdBy: SEED_USERS.maya });
    await seedTask({ title: "E2E Done invoice", status: "done", priority: "low", assignee: SEED_USERS.theo, dueDate: todayUtc(-5), createdBy: SEED_USERS.maya });

    await login(page, SEED_USERS.owner);
    await page.goto("/en/board");

    const col = (name: string) => page.locator(`section[aria-label="${name}"]`);
    await expect(col("To do").locator("h2 + span")).toHaveText("2");
    await expect(col("In progress").locator("h2 + span")).toHaveText("1");
    await expect(col("Done").locator("h2 + span")).toHaveText("1");
    await expect(col("To do").getByText("E2E Overdue draft")).toBeVisible();
    await expect(col("To do").getByText("Overdue · 3d")).toBeVisible();
    await expect(col("In progress").getByText("Due today")).toBeVisible();

    // Quick chip: Overdue
    await page.getByRole("button", { name: /^Overdue/ }).click();
    await expect(page).toHaveURL(/quick=overdue/);
    await expect(col("To do").locator('a[href*="/tasks/"]')).toHaveCount(1);
    await expect(col("In progress").locator('a[href*="/tasks/"]')).toHaveCount(0);
    await expect(col("Done").locator('a[href*="/tasks/"]')).toHaveCount(0);
    await page.getByRole("button", { name: /^Overdue/ }).click();
    await expect(page).not.toHaveURL(/quick=/);

    // Filter panel: priority + assignee combination and match count
    await page.locator('button[aria-haspopup="dialog"]').click();
    const panel = page.locator('[role="dialog"][aria-label="Filters"]');
    await expect(panel).toBeVisible();
    await panel.locator("button").filter({ hasText: /^High$/i }).click();
    await expect(page).toHaveURL(/priority=high/);
    await expect(panel.getByText("2 of 4 active tasks match")).toBeVisible();
    await panel.getByRole("button", { name: "Unassigned" }).click();
    await expect(page).toHaveURL(/assignee=unassigned/);
    await expect(panel.getByText("1 of 4 active tasks match")).toBeVisible();
    await expect(col("To do").locator('a[href*="/tasks/"]')).toHaveCount(1);
    await panel.getByRole("button", { name: "Clear all" }).click();
    await expect(page).not.toHaveURL(/priority=|assignee=/);
    await expect(panel).toHaveCount(0);

    // Search (title + description, case-insensitive)
    await page.locator("#task-search-desktop").fill("kawi");
    await expect(page).toHaveURL(/q=kawi/);
    await expect(page.locator('main a[href*="/tasks/"]')).toHaveCount(1);
    await expect(page.getByText("E2E Future quotes")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page).not.toHaveURL(/q=/);
    await expect(page.locator('main a[href*="/tasks/"]')).toHaveCount(4);

    // My tasks scope: tasks created by Raka
    await page.locator('main a[href="/en/my"]').click();
    await expect(page).toHaveURL(/\/en\/my$/);
    await expect(page.getByRole("heading", { level: 1, name: "My tasks" })).toBeVisible();
    await expect(page.locator('main a[href*="/tasks/"]')).toHaveCount(2);
    await expect(page.getByText("E2E Done invoice")).toHaveCount(0);

    // List view: default due-date order and sorting by priority
    await page.goto("/en/list");
    const rows = page.locator('main a[href*="/tasks/"]');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toContainText("E2E Done invoice");
    await expect(rows.nth(1)).toContainText("E2E Overdue draft");
    await expect(rows.nth(2)).toContainText("E2E Today review");
    await expect(rows.nth(3)).toContainText("E2E Future quotes");
    await page.locator("#task-sort").selectOption("priority");
    await expect(page).toHaveURL(/sort=priority/);
    await expect(rows.nth(0)).toContainText("E2E Overdue draft");
    await expect(rows.nth(1)).toContainText("E2E Today review");
    await expect(page.getByText("SORTED BY PRIORITY")).toBeVisible();
    await page.locator("#task-sort").selectOption("created");
    await expect(page).toHaveURL(/sort=created/);
    await expect(page.getByText("SORTED BY NEWEST")).toBeVisible();

    // Create dialog: validation + create
    await page.goto("/en/board");
    await page.getByRole("button", { name: "New task", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Create task" }).click();
    await expect(dialog.getByRole("alert")).toContainText("Add a title");
    await dialog.locator("#task-new-title").fill("E2E Created via dialog");
    await dialog.locator("#task-new-priority").selectOption("high");
    await dialog.locator("#task-new-due").fill(todayUtc(1));
    await dialog.getByRole("button", { name: "Create task" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("status").first()).toContainText("Task created.");
    await expect(col("To do").getByText("E2E Created via dialog")).toBeVisible();

    // Quick add from a column header
    await page.getByRole("button", { name: "Add task to In progress" }).click();
    const quick = page.getByRole("dialog");
    await expect(quick.getByRole("heading", { name: "Capture it now." })).toBeVisible();
    await quick.locator("#task-new-title").fill("E2E Quick add task");
    await quick.getByRole("button", { name: "Add task" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(col("In progress").getByText("E2E Quick add task")).toBeVisible();
    await expect(page.locator('section[aria-label="In progress"] h2 + span')).toHaveText("2");
  });

  test("owner edits a task in the drawer, moves it to Trash, restores and deletes permanently", async ({ page }) => {
    const taskId = await seedTask({ title: "E2E Drawer task", status: "todo", priority: "high" });
    await seedTask({ title: "E2E Untouched task", status: "todo", priority: "low" });

    await login(page, SEED_USERS.owner);
    await page.goto("/en/board");

    await page.getByRole("link", { name: /E2E Drawer task/ }).click();
    const drawer = page.locator('aside[role="dialog"]');
    await expect(drawer.locator("#task-title")).toHaveValue("E2E Drawer task");

    await drawer.locator("#task-title").fill("E2E Edited title");
    await drawer.locator("#task-status").selectOption("in_progress");
    await drawer.locator("#task-priority").selectOption("medium");
    await drawer.locator("#task-assignee").selectOption({ label: "Maya Kusuma" });
    await drawer.getByRole("button", { name: "Save changes" }).click();
    await expect(drawer.getByRole("status").filter({ hasText: "Changes saved." })).toBeVisible();
    await expect(drawer.getByText(/renamed it from/)).toBeVisible();
    await expect(drawer.getByText(/moved this task from To do to In progress/)).toBeVisible();
    await expect(drawer.getByText(/assigned this task to Maya Kusuma/)).toBeVisible();

    // Board behind the drawer refreshed: card now in In progress with assignee and Medium priority.
    const inProgress = page.locator('section[aria-label="In progress"]');
    await expect(inProgress.getByText("E2E Edited title")).toBeVisible();
    await expect(inProgress.getByText("Maya Kusuma")).toBeVisible();
    await drawer.getByRole("button", { name: "Close" }).click();
    await expect(drawer).toHaveCount(0);

    // Move to Trash from the drawer
    await inProgress.getByRole("link", { name: /E2E Edited title/ }).click();
    await expect(drawer.locator("#task-title")).toHaveValue("E2E Edited title");
    await drawer.getByRole("button", { name: "Move to Trash" }).click();
    const confirm = page.locator('[role="alertdialog"]');
    await expect(confirm.getByRole("heading", { name: "Move this task to Trash?" })).toBeVisible();
    await confirm.getByRole("button", { name: "Move to Trash" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByRole("status").first()).toContainText("Task moved to Trash.");
    await expect(page.locator('section[aria-label="In progress"]').getByText("E2E Edited title")).toHaveCount(0);

    // Trash: row metadata + restore
    await page.goto("/en/trash");
    await expect(page.getByRole("heading", { level: 1, name: "Trash" })).toBeVisible();
    const trashRow = page
      .locator("main div.rounded-2xl")
      .filter({ has: page.getByRole("heading", { level: 3, name: "E2E Edited title" }) })
      .first();
    await expect(trashRow).toContainText("Deleted by Raka Wijaya");
    await trashRow.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByRole("status").first()).toContainText("Task restored to the board.");
    await expect(page.getByText("Trash is empty.")).toBeVisible();

    // Back on the board, then delete permanently via Trash
    await page.goto("/en/board");
    await expect(page.locator('section[aria-label="In progress"]').getByText("E2E Edited title")).toBeVisible();
    await page.locator('section[aria-label="In progress"]').getByRole("link", { name: /E2E Edited title/ }).click();
    await expect(drawer.locator("#task-title")).toHaveValue("E2E Edited title");
    await drawer.getByRole("button", { name: "Move to Trash" }).click();
    await confirm.getByRole("button", { name: "Move to Trash" }).click();
    await expect(drawer).toHaveCount(0);

    await page.goto("/en/trash");
    const row2 = page
      .locator("main div.rounded-2xl")
      .filter({ has: page.getByRole("heading", { level: 3, name: "E2E Edited title" }) })
      .first();
    await row2.getByRole("button", { name: "Delete permanently" }).click();
    const perm = page.locator('[role="alertdialog"]');
    await expect(perm.getByRole("heading", { name: "Delete permanently?" })).toBeVisible();
    await expect(perm).toContainText("entire activity history");
    await perm.getByRole("button", { name: "Delete permanently" }).click();
    await expect(page.getByRole("status").first()).toContainText("Task deleted permanently.");
    await expect(page.getByText("Trash is empty.")).toBeVisible();

    const { data: gone } = await admin.from("tasks").select("id").eq("id", taskId);
    const { data: acts } = await admin.from("task_activities").select("id").eq("task_id", taskId);
    expect(gone ?? []).toHaveLength(0);
    expect(acts ?? []).toHaveLength(0);
  });

  test("read-only member and assignee see the right controls (UI)", async ({ browser }) => {
    await seedTask({ title: "E2E Assigned task", status: "in_progress", priority: "high", assignee: SEED_USERS.dimas, createdBy: SEED_USERS.owner });
    await seedTask({ title: "E2E Unassigned task", status: "todo", priority: "low", createdBy: SEED_USERS.owner });

    // Unrelated member (Maya): read-only drawer, no draggable cards.
    const maya = await newSession(browser);
    await login(maya.page, SEED_USERS.maya);
    await maya.page.goto("/en/board");
    await expect(maya.page.locator('main a[href*="/tasks/"]')).toHaveCount(2);
    await expect(maya.page.locator('main a[href*="/tasks/"][draggable="true"]')).toHaveCount(0);
    await maya.page.getByRole("link", { name: /E2E Assigned task/ }).click();
    const mayaDrawer = maya.page.locator('aside[role="dialog"]');
    await expect(mayaDrawer.getByText("Read-only for you.")).toBeVisible();
    await expect(mayaDrawer.locator("input, select, textarea")).toHaveCount(0);
    await expect(mayaDrawer.getByRole("button")).toHaveCount(1); // only the Close button
    await expect(mayaDrawer.getByRole("button", { name: "Move to Trash" })).toHaveCount(0);
    await maya.context.close();

    // Assignee (Dimas): can edit, assignee locked, no Trash button, only assigned card draggable.
    const dimas = await newSession(browser);
    await login(dimas.page, SEED_USERS.dimas);
    await dimas.page.goto("/en/board");
    await expect(dimas.page.locator('section[aria-label="In progress"] a[draggable="true"]')).toHaveCount(1);
    await expect(dimas.page.locator('section[aria-label="To do"] a[draggable="true"]')).toHaveCount(0);
    await dimas.page.getByRole("link", { name: /E2E Assigned task/ }).click();
    const dimasDrawer = dimas.page.locator('aside[role="dialog"]');
    await expect(dimasDrawer.locator("#task-title")).toHaveValue("E2E Assigned task");
    await expect(dimasDrawer.locator("#task-assignee")).toHaveCount(0);
    await expect(dimasDrawer.getByText("Only the owner or creator can change the assignee.")).toBeVisible();
    await expect(dimasDrawer.getByRole("button", { name: "Move to Trash" })).toHaveCount(0);
    await dimasDrawer.locator("#task-status").selectOption("done");
    await dimasDrawer.getByRole("button", { name: "Save changes" }).click();
    await expect(dimasDrawer.getByRole("status").filter({ hasText: "Changes saved." })).toBeVisible();
    await expect(dimasDrawer.getByText(/moved this task from In progress to Done/)).toBeVisible();
    await dimas.context.close();
  });

  test.afterEach(async () => {
    await deleteAllTasks();
  });
});
