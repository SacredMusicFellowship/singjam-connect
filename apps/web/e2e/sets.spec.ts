import { expect, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { randomUUID } from "node:crypto";
import { admin, createFreshMember, deleteMember } from "./support/supabase";

test("a member creates a set, adds a song and deletes the set", async ({ page, freshMember }) => {
  await openPage(page, "/set/new");
  await page.getByPlaceholder("e.g. Friday night gig").fill("Porch rehearsal");
  await page.getByRole("button", { name: "Create set" }).click();
  await expect(page.getByRole("heading", { name: "Porch rehearsal", level: 1 })).toBeVisible();

  const { data: set } = await admin.from("sets").select("id").eq("owner_user_id", freshMember.id).single();

  await page.getByPlaceholder("Search songs…").fill("Paper Boats");
  await page.getByRole("listitem").filter({ hasText: "Paper Boats" }).getByRole("button", { name: "Add to set list" }).click();
  // The new member doesn't know the song yet, so the set asks how well they know it.
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await expect
    .poll(async () => (await admin.from("set_songs").select("id", { count: "exact", head: true }).eq("set_id", set!.id)).count)
    .toBe(1);

  await expect(page.getByRole("link", { name: "Paper Boats" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Delete set" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page).toHaveURL(/\/sets/, { timeout: 15_000 });
  await expect.poll(async () => (await admin.from("sets").select("id").eq("id", set!.id)).data?.length).toBe(0);
});

test("a set's QR code encodes its invite link, and that link opens the set", async ({ page, freshMember }) => {
  const { data: set } = await admin
    .from("sets")
    .insert({ name: "Front porch songs", owner_user_id: freshMember.id, link_sharing: "private" })
    .select("id, short_code")
    .single();

  await openPage(page, "/sets");
  const link = await page.request.post(`/api/sets/${set!.id}/invite/link`, { data: { role: "viewer" } });
  expect(link.ok()).toBe(true);
  const { url } = await link.json();
  expect(new URL(url).pathname).toBe(`/set/${set!.short_code}`);
  const token = new URL(url).searchParams.get("invite")!;

  const qr = await page.request.get(`/api/sets/${set!.id}/qr?invite=${token}`);
  expect(qr.status()).toBe(200);
  expect(qr.headers()["content-type"]).toBe("image/png");
  expect((await qr.body()).subarray(1, 4).toString()).toBe("PNG");
  expect((await page.request.get(`/api/sets/${set!.id}/qr?invite=not-a-token`)).status()).toBe(404);

  await openPage(page, `/set/${set!.short_code}?invite=${token}`);
  await expect(page.getByRole("heading", { name: "Front porch songs", level: 1 })).toBeVisible();
  await admin.from("sets").delete().eq("id", set!.id);
});

test("a song in a maqam shows the maqam beside its set key, as in E Hicaz", async ({ page, freshMember }) => {
  const ilahi = scenario.songs.find((s) => s.score_url)!;
  const { data: set, error } = await admin.from("sets").insert({ name: "Meşk night", owner_user_id: freshMember.id }).select("id").single();
  if (error || !set) throw error;
  const { error: rowError } = await admin
    .from("set_songs")
    .insert({ set_id: set.id, song_id: ilahi.id, position: 0, key_note: "E", added_by_user_id: freshMember.id });
  if (rowError) throw rowError;

  await openPage(page, `/set/${set.id}`);
  const keyLine = page.getByLabel(`Key for ${ilahi.title}`).locator("xpath=../..");
  await expect(page.getByLabel(`Key for ${ilahi.title}`)).toHaveValue("E");
  await expect(keyLine).toContainText("Hicaz");
  // The line under the title leaves the maqam to the key and keeps the usul.
  const row = keyLine.locator("xpath=..");
  await expect(row).toContainText("Usul: Sofyan");
  await expect(row).not.toContainText("Maqam: Hicaz");
});

test("a member searches their sets and sorts them A–Z", async ({ page, freshMember }) => {
  const { error } = await admin.from("sets").insert([
    { name: "Autumn ballads", owner_user_id: freshMember.id, created_at: "2026-01-01T00:00:00Z" },
    { name: "Porch rehearsal", owner_user_id: freshMember.id, created_at: "2026-02-01T00:00:00Z" },
    { name: "Winter carols", owner_user_id: freshMember.id, created_at: "2026-03-01T00:00:00Z" },
  ]);
  if (error) throw error;

  await openPage(page, "/sets");
  const yourSets = page.locator("section").filter({ has: page.getByRole("heading", { name: "Your sets" }) });
  const setNames = yourSets.locator("p.font-semibold");
  await expect(setNames).toHaveText(["Winter carols", "Porch rehearsal", "Autumn ballads"]);

  await page.getByRole("button", { name: "Newest" }).click();
  await page.getByRole("button", { name: "A–Z" }).click();
  await expect(setNames).toHaveText(["Autumn ballads", "Porch rehearsal", "Winter carols"]);
  await expect(page).toHaveURL(/order=az/);

  await page.getByRole("button", { name: "A–Z" }).click();
  await page.getByRole("button", { name: "Z–A" }).click();
  await expect(setNames).toHaveText(["Winter carols", "Porch rehearsal", "Autumn ballads"]);
  await expect(page).toHaveURL(/order=za/);

  await page.getByRole("textbox", { name: "Search sets" }).fill("porch");
  await expect(setNames).toHaveText(["Porch rehearsal"]);
  await expect(page).toHaveURL(/q=porch/);

  await page.getByRole("textbox", { name: "Search sets" }).fill("no such set");
  await expect(page.getByText("No sets match “no such set”.")).toBeVisible();
});

test("more than 20 public sets: Load more pages through them, and search finds the older ones", async ({ page, freshMember }) => {
  const owner = await createFreshMember();
  const tag = `Paging${randomUUID().slice(0, 6)}`;
  try {
    const { error } = await admin.from("sets").insert(
      Array.from({ length: 22 }, (_, i) => ({
        name: `${tag} set ${String(i + 1).padStart(2, "0")}`,
        owner_user_id: owner.id,
        link_sharing: "public",
        created_at: new Date(Date.UTC(2099, 0, 1, 0, i)).toISOString(),
      }))
    );
    if (error) throw error;

    await openPage(page, "/sets");
    const publicSets = page.locator("section").filter({ has: page.getByRole("heading", { name: "Public sets" }) });
    const mine = publicSets.locator("p.font-semibold", { hasText: tag });
    const loadMore = publicSets.getByRole("button", { name: "Load more" });
    await expect(loadMore).toBeVisible();
    // Other browsers run this test at the same time with their own 22 sets, so keep paging.
    while (await loadMore.isVisible()) {
      await loadMore.click();
      await expect(publicSets.getByRole("button", { name: "Loading…" })).toHaveCount(0);
    }
    await expect(mine).toHaveCount(22);

    await openPage(page, "/sets");
    await page.getByRole("textbox", { name: "Search sets" }).fill(`${tag} set 01`);
    await expect(mine).toHaveText([`${tag} set 01`]);
  } finally {
    await deleteMember(owner.id);
  }
});
