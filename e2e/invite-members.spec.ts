import { expect, test } from "@playwright/test";

import { createTempUser, login, newSession, removeTempUser, resetBaseline, SEED_USERS } from "./support";

test.describe("invitations and member management", () => {
  test.beforeEach(async () => {
    await resetBaseline();
  });

  test.afterAll(async () => {
    await resetBaseline();
  });

  test("owner invites (validation + dev link), invitee accepts, owner removes and access is lost", async ({ browser }) => {
    const stamp = Date.now().toString(36);
    const email = `e2e-invite-${stamp}@taskflow.dev`;
    await createTempUser(email, "E2E Invitee");

    try {
      const owner = await newSession(browser);
      await login(owner.page, SEED_USERS.owner);
      await owner.page.goto("/en/members");

      await owner.page.getByRole("button", { name: "Invite member" }).click();
      const dialog = owner.page.getByRole("dialog");

      // Validation: empty and existing-member addresses.
      await dialog.getByRole("button", { name: "Send invitation" }).click();
      await expect(dialog.getByRole("alert")).toContainText("Enter a complete email address");
      await dialog.locator("#invite-email").fill(SEED_USERS.maya);
      await dialog.getByRole("button", { name: "Send invitation" }).click();
      await expect(dialog.getByRole("alert")).toContainText("already a member of Studio North");

      // Valid invite -> dev mode shows the single-use link dialog.
      await dialog.locator("#invite-email").fill(email);
      await dialog.getByRole("button", { name: "Send invitation" }).click();
      const linkParagraph = dialog.locator("p.font-mono");
      await expect(linkParagraph).toContainText("/en/invite/");
      const inviteText = (await linkParagraph.innerText()).trim();
      const match = inviteText.match(/https?:\/\/\S+\/en\/invite\/[A-Za-z0-9_-]+/);
      expect(match, `invite link in dev dialog: ${inviteText}`).not.toBeNull();
      const inviteUrl = match![0];
      await dialog.getByRole("button", { name: "Done" }).click();
      await expect(owner.page.getByText(email).filter({ visible: true }).first()).toBeVisible();

      // Invitee signs in (no workspace yet) and accepts from the link.
      const invitee = await newSession(browser);
      await login(invitee.page, email);
      await invitee.page.goto(new URL(inviteUrl).pathname);
      await expect(invitee.page.getByRole("heading", { level: 1, name: "Join Studio North." })).toBeVisible();
      await invitee.page.getByRole("button", { name: "Accept & join Studio North" }).click();
      await expect(invitee.page).toHaveURL(/\/en\/board$/);
      await expect(invitee.page.getByRole("heading", { level: 1, name: "Board" })).toBeVisible();
      await expect(invitee.page.locator('a[href="/en/trash"]')).toHaveCount(0);
      // Members cannot open Trash.
      await invitee.page.goto("/en/trash");
      await expect(invitee.page).toHaveURL(/\/en\/board$/);

      // Owner sees the new member (6 people) and no pending invitation left.
      await owner.page.reload();
      await expect(owner.page.getByText("E2E Invitee")).toBeVisible();
      await expect(owner.page.getByText(email).filter({ visible: true }).first()).toBeVisible();
      await expect(owner.page.getByText("6 people").first()).toBeVisible();
      await expect(owner.page.getByText("No pending invitations")).toBeVisible();

      // Owner removes the member.
      const rowMenu = owner.page
        .locator("main div")
        .filter({ has: owner.page.getByText("E2E Invitee", { exact: true }) })
        .locator('button[aria-label="Member actions"]:visible')
        .last();
      await rowMenu.click();
      await owner.page.getByRole("menuitem", { name: "Remove from workspace" }).click();
      const confirm = owner.page.locator('[role="alertdialog"]');
      await expect(confirm.getByRole("heading", { name: /Remove E2E Invitee from Studio North\?/ })).toBeVisible();
      await confirm.getByRole("button", { name: "Remove member" }).click();
      await expect(owner.page.getByRole("status").first()).toContainText("E2E Invitee removed from Studio North.");
      await expect(owner.page.getByText(email).filter({ visible: true })).toHaveCount(0);
      await expect(owner.page.getByText("5 people").first()).toBeVisible();

      // Removed member loses access immediately: board redirects to onboarding.
      await invitee.page.goto("/en/board");
      await expect(invitee.page).toHaveURL(/\/en\/onboarding$/);
      await expect(invitee.page.getByRole("heading", { level: 1, name: "Name your studio's desk." })).toBeVisible();

      await invitee.context.close();
      await owner.context.close();
    } finally {
      await removeTempUser(email);
    }
  });
});
