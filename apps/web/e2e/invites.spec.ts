import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import { openPage, signIn } from "./support/signIn";
import { admin, createFreshMember, createJam, deleteMember } from "./support/supabase";

test("a host invites a member to their jam and the member sees the invite", async ({ page, browser, freshMember: host }) => {
  const guest = await createFreshMember();
  const jamName = `Fixture Jam ${randomUUID().slice(0, 6)}`;
  const jam = await createJam(host.id, jamName);
  try {
    await openPage(page, "/friends");
    await page.getByPlaceholder("Search by name, username, or email").fill(guest.username);
    await page.getByRole("button", { name: "Invite to jam" }).click();
    await page.getByRole("listitem").filter({ hasText: jamName }).getByRole("button", { name: "Invite" }).click();

    await expect
      .poll(async () => (await admin.from("jam_invites").select("status").eq("jam_id", jam.id).eq("invited_user_id", guest.id)).data)
      .toEqual([{ status: "pending" }]);

    const guestContext = await browser.newContext();
    const guestPage = await guestContext.newPage();
    await signIn(guestPage, guest.email);
    await openPage(guestPage, "/notifications");
    await expect(guestPage.getByText(jamName).first()).toBeVisible();
    await guestContext.close();
  } finally {
    await admin.from("jams").delete().eq("id", jam.id);
    await deleteMember(guest.id);
  }
});

test("someone going to a community jam can invite a member to it", async ({ page, freshMember: attendee }) => {
  const host = await createFreshMember();
  const guest = await createFreshMember();
  const jamName = `Fixture Jam ${randomUUID().slice(0, 6)}`;
  const jam = await createJam(host.id, jamName);
  try {
    await admin.from("jam_rsvps").insert({ jam_id: jam.id, user_id: attendee.id, status: "attending" }).throwOnError();

    await openPage(page, "/friends");
    await page.getByPlaceholder("Search by name, username, or email").fill(guest.username);
    await page.getByRole("button", { name: "Invite to jam" }).click();
    await page.getByRole("listitem").filter({ hasText: jamName }).getByRole("button", { name: "Invite" }).click();

    await expect
      .poll(async () => (await admin.from("jam_invites").select("status, invited_by").eq("jam_id", jam.id).eq("invited_user_id", guest.id)).data)
      .toEqual([{ status: "pending", invited_by: attendee.id }]);

    // The invite names whoever sent it in full, not just their first name.
    const lastName = `Fixture${attendee.username.replace("e2e_", "")}`;
    await expect
      .poll(async () => (await admin.from("notifications").select("title").eq("user_id", guest.id)).data?.map((n) => n.title))
      .toContain(`${attendee.firstName} ${lastName} invited you to ${jamName}`);
  } finally {
    await admin.from("jams").delete().eq("id", jam.id);
    await deleteMember(guest.id);
    await deleteMember(host.id);
  }
});

test("anyone can share a community jam, even signed out", async ({ browser }) => {
  const host = await createFreshMember();
  const jamName = `Fixture Jam ${randomUUID().slice(0, 6)}`;
  const jam = await createJam(host.id, jamName);
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const visitor = await context.newPage();
    await openPage(visitor, `/jam/${jam.id}`);
    await expect(visitor.getByRole("heading", { name: jamName })).toBeVisible();
    await expect(visitor.getByRole("button", { name: "Share" })).toBeVisible();
  } finally {
    await context.close();
    await admin.from("jams").delete().eq("id", jam.id);
    await deleteMember(host.id);
  }
});

test("the host of a private jam can share it, as an invite link", async ({ page, freshMember: host }) => {
  const jamName = `Fixture Jam ${randomUUID().slice(0, 6)}`;
  const jam = await createJam(host.id, jamName);
  try {
    await admin.from("jams").update({ visibility: "private" }).eq("id", jam.id).throwOnError();
    await openPage(page, `/jam/${jam.id}`);
    await expect(page.getByRole("heading", { name: jamName })).toBeVisible();
    await expect(page.getByRole("button", { name: "Share", exact: true })).toBeVisible();
  } finally {
    await admin.from("jams").delete().eq("id", jam.id);
  }
});
