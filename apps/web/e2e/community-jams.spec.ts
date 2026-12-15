import { expect, refs, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin, createJam } from "./support/supabase";

const seeded = refs.jams.communityUpcoming;

test("the home page lists community jams to members and a sign-in link to visitors", async ({ browser, page, freshMember }) => {
  await openPage(page, "/");
  await expect(page.getByRole("heading", { name: "Community jams" })).toBeVisible();
  await expect(page.getByText(seeded.name!)).toBeVisible();

  const visitor = await browser.newPage();
  await openPage(visitor, "/");
  await expect(visitor.getByRole("link", { name: /Sign in to see them/ })).toBeVisible();
  await expect(visitor.getByText(seeded.name!)).toHaveCount(0);
  await visitor.close();
});

test("a host shows a community jam's address to everyone, before RSVP", async ({ browser, page, freshMember }) => {
  const jam = await createJam(freshMember.id, "Jam in the park");
  try {
    await openPage(page, `/jam/${jam.id}/edit`);
    await page.getByText("Show the full address to everyone").click();
    await page.getByRole("button", { name: "Preview changes" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).not.toHaveURL(/\/edit$/);
    await expect.poll(async () => {
      const { data } = await admin.from("jams").select("address_public").eq("id", jam.id).single();
      return data?.address_public;
    }).toBe(true);

    const visitor = await browser.newPage();
    await openPage(visitor, `/jam/${jam.id}`);
    await expect(visitor.getByText("1 Fixture Lane, Harbor Point, CA 90002").first()).toBeVisible();
    await expect(visitor.getByText("Full address shown after RSVP")).toHaveCount(0);
    await visitor.close();
  } finally {
    await admin.from("jams").delete().eq("id", jam.id);
  }
});

test("a public jam's set list is never private, and switches to Open join 30 minutes before the jam", async ({ browser, page, freshMember }) => {
  const jam = await createJam(freshMember.id, "Jam with a set list");
  const { data: set, error } = await admin
    .from("sets")
    .insert({ name: "Songs for the park", owner_user_id: freshMember.id, jam_id: jam.id, link_sharing: "private" })
    .select("id, link_sharing")
    .single();
  if (error) throw error;
  expect(set.link_sharing).toBe("public");
  try {
    const visitor = await browser.newPage();
    await openPage(visitor, `/jam/${jam.id}`);
    await expect(visitor.getByRole("link", { name: /Songs for the park/ })).toBeVisible();

    await openPage(page, `/set/${set.id}`);
    await expect(page.getByRole("button", { name: "Open join", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Private", exact: true })).toHaveCount(0);
    await expect(page.getByText("Switches to Open join 30 minutes before the jam starts")).toBeVisible();

    // An hour out it waits; 20 minutes out it switches.
    const at = (minutes: number) => new Date(Date.now() + minutes * 60 * 1000).toISOString();
    await admin.from("jams").update({ starts_at: at(60), ends_at: at(180) }).eq("id", jam.id);
    await admin.rpc("open_join_jam_sets").throwOnError();
    expect((await admin.from("sets").select("link_sharing").eq("id", set.id).single()).data?.link_sharing).toBe("public");

    await admin.from("jams").update({ starts_at: at(20), ends_at: at(140) }).eq("id", jam.id);
    await admin.rpc("open_join_jam_sets").throwOnError();
    expect((await admin.from("sets").select("link_sharing").eq("id", set.id).single()).data?.link_sharing).toBe("link");
    await openPage(visitor, `/set/${set.id}`);
    await expect(visitor.getByText("Join this set list")).toBeVisible();

    // The host can switch it back, and it stays Public.
    await openPage(page, `/set/${set.id}`);
    await page.getByRole("button", { name: "Public", exact: true }).click();
    await expect.poll(async () => (await admin.from("sets").select("link_sharing").eq("id", set.id).single()).data?.link_sharing).toBe("public");
    await admin.rpc("open_join_jam_sets").throwOnError();
    expect((await admin.from("sets").select("link_sharing").eq("id", set.id).single()).data?.link_sharing).toBe("public");
    await visitor.close();
  } finally {
    await admin.from("jams").delete().eq("id", jam.id);
  }
});
