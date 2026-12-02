import { expect, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

test("a member switches one category's email off on the Account page and it stays off", async ({ page, freshMember }) => {
  await openPage(page, "/notifications");
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/account#notifications$/);
  const setsEmail = page.getByRole("switch", { name: "Sets email" });
  await expect(setsEmail).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("switch", { name: "Sets push" })).toHaveAttribute("aria-checked", "true");

  await setsEmail.click();
  await expect(setsEmail).toHaveAttribute("aria-checked", "false");
  await expect
    .poll(async () => (await admin.from("notification_preferences").select("sets_email, sets_push, jams_email, hosting_email").eq("user_id", freshMember.id)).data)
    .toEqual([{ sets_email: false, sets_push: true, jams_email: true, hosting_email: true }]);

  await expect(page.getByRole("switch", { name: "Jams you host push" })).toHaveAttribute("aria-checked", "true");

  await page.reload();
  await expect(page.getByRole("switch", { name: "Sets email" })).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("switch", { name: "Invites and jams you're going to email" })).toHaveAttribute("aria-checked", "true");
});

test("the profile page's Notification settings button opens the switches", async ({ page, freshMember }) => {
  await openPage(page, "/profile");
  await page.getByRole("link", { name: "Notification settings" }).click();
  await expect(page).toHaveURL(/\/account#notifications$/);
  await expect(page.getByRole("switch", { name: "Jams you host push" })).toBeVisible();
});
