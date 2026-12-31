import { expect, refs, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

const repertoireCount = async (userId: string) =>
  (await admin.from("user_songs").select("song_id", { count: "exact", head: true }).eq("user_id", userId)).count;

test("a new member adds a suggested song to their repertoire and removes it", async ({ page, freshMember }) => {
  await openPage(page, "/repertoire");
  await expect(page.getByText("Your repertoire is empty")).toBeVisible();

  await expect(page.getByText("Songs you might know")).toBeVisible();
  await page.getByRole("button", { name: "Want to learn it" }).first().click();
  await expect(page.getByText("1 song", { exact: true })).toBeVisible();
  await expect.poll(() => repertoireCount(freshMember.id)).toBe(1);

  // Whichever song was suggested first: read its title back from the repertoire row.
  const select = page.getByRole("checkbox", { name: /^Select (?!all$)/ });
  const title = ((await select.getAttribute("aria-label")) ?? (await select.evaluate((el) => (el as HTMLInputElement).labels?.[0]?.textContent ?? ""))).replace(/^Select /, "");
  await expect(page.getByRole("combobox", { name: `Role for ${title}` })).toHaveValue("learn");

  await select.check();
  await page.getByRole("button", { name: /^Remove/ }).click();
  await expect(page.getByText("Remove 1 song?")).toBeVisible();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("0 songs", { exact: true })).toBeVisible();
  await expect.poll(() => repertoireCount(freshMember.id)).toBe(0);
});

test("changing a song's role on its page doesn't load the page again, and the set shows the new role on the way back", async ({ page, freshMember }) => {
  const song = scenario.songs.find((s) => s.title === "Paper Boats")!;
  const { data: set } = await admin.from("sets").insert({ name: "Porch rehearsal", owner_user_id: freshMember.id }).select("id").single().throwOnError();
  await admin.from("set_songs").insert({ set_id: set!.id, song_id: song.id, position: 0 }).throwOnError();
  await openPage(page, `/set/${set!.id}`);
  await page.getByRole("main").getByRole("link", { name: song.title }).first().click();
  await expect(page.getByRole("heading", { name: song.title, level: 1 })).toBeVisible();

  // Each load counts towards the limit on how many song pages one address can open.
  const address = new URL(page.url()).pathname;
  const loads: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === address) loads.push(r.url());
  });
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Want to learn it" }).first().click();
  await expect.poll(() => repertoireCount(freshMember.id)).toBe(1);
  await main.getByRole("button", { name: "Remove from my repertoire" }).click();
  await main.getByRole("button", { name: "Remove", exact: true }).click();
  await expect.poll(() => repertoireCount(freshMember.id)).toBe(0);
  await main.getByRole("button", { name: "Want to learn it" }).first().click();
  await expect.poll(() => repertoireCount(freshMember.id)).toBe(1);
  await page.waitForTimeout(500);
  expect(loads).toEqual([]);

  await page.goBack();
  await expect(main.getByText("Learning", { exact: true }).first()).toBeVisible();
  await expect(main.getByRole("button", { name: "Want to learn it" })).toHaveCount(0);
});

test("a member selects all of their songs in search results and changes their role", async ({ page, freshMember }) => {
  // Two songs by one songwriter, so a search for the writer returns both.
  const writerId = scenario.songComposers.find((c) => c.song_id === refs.songs[0].id)!.person_id;
  const writer = scenario.people.find((p) => p.id === writerId)!;
  const songIds = [...new Set(scenario.songComposers.filter((c) => c.person_id === writerId).map((c) => c.song_id))].slice(0, 2);
  expect(songIds).toHaveLength(2);
  const { error } = await admin.from("user_songs").insert(songIds.map((song_id) => ({ user_id: freshMember.id, song_id, confidence: "learn" })));
  expect(error).toBeNull();

  await openPage(page, "/repertoire");
  await page.getByPlaceholder(/^Search by title/).fill(writer.name.split(" ").pop()!);
  await page.getByRole("checkbox", { name: "Select all 2 of your songs" }).check();
  await expect(page.getByText("2 selected")).toBeVisible();
  await page.getByRole("combobox").filter({ has: page.getByRole("option", { name: "Change role…" }) }).selectOption("support");

  await expect.poll(async () => {
    const { data } = await admin.from("user_songs").select("confidence").eq("user_id", freshMember.id);
    return (data ?? []).map((r) => r.confidence);
  }).toEqual(["support", "support"]);
});

test("a member still gets their own controls on a song when the jammer count fails", async ({ page, freshMember }) => {
  await admin.from("user_songs").insert({ user_id: freshMember.id, song_id: refs.songs[0].id, confidence: "learn" });
  await page.route("**/api/songs/*/count", (route) => route.fulfill({ status: 502, contentType: "text/html", body: "<h1>Bad gateway</h1>" }));
  await openPage(page, `/songs/${refs.songs[0].slug}`);
  await expect(page.getByRole("combobox", { name: "My key", exact: true }).first()).toBeVisible();
});
