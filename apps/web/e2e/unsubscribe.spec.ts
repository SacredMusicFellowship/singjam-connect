import { expect, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin, createFreshMember, deleteMember, unsubscribeLink } from "./support/supabase";

test("an email's unsubscribe link turns off that category's email without signing in, and Undo turns it back on", async ({ page }) => {
  const member = await createFreshMember();
  try {
    await openPage(page, unsubscribeLink(member.id, "sets"));
    await expect(page.getByRole("heading", { name: "Unsubscribe from these emails?" })).toBeVisible();
    await expect(page.getByText("This turns off email for “Sets”.")).toBeVisible();
    // Opening the page alone changes nothing (mail scanners open links).
    expect((await admin.from("notification_preferences").select("user_id").eq("user_id", member.id)).data).toEqual([]);

    await page.getByRole("button", { name: "Unsubscribe" }).click();
    await expect(page.getByRole("heading", { name: "You're unsubscribed" })).toBeVisible();
    await expect
      .poll(async () => (await admin.from("notification_preferences").select("sets_email, jams_email").eq("user_id", member.id)).data)
      .toEqual([{ sets_email: false, jams_email: true }]);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("heading", { name: "You're subscribed again" })).toBeVisible();
    await expect
      .poll(async () => (await admin.from("notification_preferences").select("sets_email").eq("user_id", member.id)).data)
      .toEqual([{ sets_email: true }]);
  } finally {
    await deleteMember(member.id);
  }
});

test("a tampered unsubscribe link changes nothing", async ({ page }) => {
  await openPage(page, "/unsubscribe?token=00000000-0000-0000-0000-000000000000.jams.forged");
  await expect(page.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Unsubscribe" })).toHaveCount(0);
});
