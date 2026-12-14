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
  await expect(visitor.getByRole("link", { name: /Sign in to see more jams/ })).toBeVisible();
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
