import { expect, refs, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

const jam = refs.jams.communityUpcoming;

async function rsvpStatus(jamId: string, userId: string) {
  const { data } = await admin.from("jam_rsvps").select("status").eq("jam_id", jamId).eq("user_id", userId).maybeSingle();
  return data?.status ?? null;
}

test("a member RSVPs to a community jam, sees the full address and their name, then cancels and their name goes", async ({ page, freshMember }) => {
  await openPage(page, `/jam/${jam.id}`);
  await expect(page.getByText("Full address shown after RSVP")).toBeVisible();

  const myRow = page.locator(`a[href="/u/${freshMember.username}"]`);
  await page.getByRole("button", { name: "RSVP" }).click();
  await expect(page.getByText("You're going")).toBeVisible();
  await expect(myRow.first()).toBeVisible();
  await expect(page.getByText(jam.full_address!).first()).toBeVisible();
  await expect.poll(() => rsvpStatus(jam.id, freshMember.id)).toBe("attending");

  await page.getByRole("button", { name: "Cancel RSVP" }).click();
  await expect(page.getByRole("button", { name: "RSVP" })).toBeVisible();
  await expect(myRow).toHaveCount(0);
  await expect.poll(() => rsvpStatus(jam.id, freshMember.id)).not.toBe("attending");
});

test("an invited member accepts and shows as going straight away", async ({ page, freshMember }) => {
  const invited = refs.jams.privateUpcoming;
  const { error } = await admin.from("jam_invites").insert({ jam_id: invited.id, invited_user_id: freshMember.id, invited_by: invited.host_user_id, status: "pending" });
  expect(error).toBeNull();
  await openPage(page, `/jam/${invited.id}`);

  await page.getByRole("button", { name: "Accept & RSVP" }).click();
  await expect(page.getByText("You're going")).toBeVisible();
  await expect(page.locator(`a[href="/u/${freshMember.username}"]`).first()).toBeVisible();
  await expect.poll(() => rsvpStatus(invited.id, freshMember.id)).toBe("attending");
});
