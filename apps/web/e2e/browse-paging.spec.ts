import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// Only the production build CI runs can show a page being served from the cache.
const cached = !!process.env.CI || process.env.E2E_PROD === "1";

test.use({ actionTimeout: 10_000 });

const COUNT = 45;
const title = (n: number, s: string) => `Kelp Song ${String(n).padStart(2, "0")} ${s}`;

// A songwriter of this test's own with 45 songs: 01–30 Folk, 31–45 Gospel, every fifth
// a Ballad, and written in 1901–1945.
async function makeSongwriter() {
  const s = randomUUID().slice(0, 8);
  const { data: tags } = await admin.from("tags").select("id, name").eq("type", "genre").in("name", ["Folk", "Gospel"]);
  const tagId = (name: string) => tags!.find((t) => t.name === name)!.id;
  const { data: person } = await admin.from("people").insert({ name: `Ottoline Brack ${s}` }).select("id, slug").single();
  const { data: songs } = await admin.from("songs")
    .insert(Array.from({ length: COUNT }, (_, i) => ({ title: title(i + 1, s), slug: "x", vibe: (i + 1) % 5 ? "Banger" : "Ballad", year_written: 1901 + i }))).select("id, title");
  const numbered = songs!.map((song) => ({ id: song.id as string, n: Number(song.title.match(/Song (\d+)/)![1]) }));
  await admin.from("song_composers").insert(numbered.map((x) => ({ song_id: x.id, person_id: person!.id })));
  await admin.from("song_tags").insert(numbered.map((x) => ({ song_id: x.id, tag_id: tagId(x.n <= 30 ? "Folk" : "Gospel") })));
  return {
    s, path: `/people/${person!.slug}`, idOf: (n: number) => numbered.find((x) => x.n === n)!.id,
    async remove() {
      await admin.from("songs").delete().in("id", numbered.map((x) => x.id));
      await admin.from("people").delete().eq("id", person!.id);
    },
  };
}

test("a visitor pages through a long list, and Back and a shared link keep their place", async ({ page, request, baseURL, isMobile }) => {
  const writer = await makeSongwriter();
  const song = (n: number) => page.getByText(title(n, writer.s), { exact: true });
  try {
    // The cached page holds the first 20 songs only, whatever page is asked for.
    const html = await (await request.get(`${writer.path}?page=3`)).text();
    expect(html).toContain(title(20, writer.s));
    expect(html).not.toContain(title(21, writer.s));
    if (cached) expect((await request.get(`${writer.path}?page=2`)).headers()["x-nextjs-cache"]).toBe("HIT");

    await openPage(page, writer.path);
    const next = await hydrated(page.getByRole("button", { name: "Next page" }));
    await expect(page.getByText("1–20 of 45 songs")).toBeVisible();
    if (!isMobile) await expect(page.getByRole("button", { name: "First page" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Previous page" })).toBeDisabled();

    // Songs come straight from the database, never through a function on our own server.
    const ours: string[] = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.origin === new URL(baseURL!).origin && !url.pathname.startsWith("/_next/") && url.pathname === writer.path) ours.push(r.url());
    });
    await next.click();
    await expect(page.getByText("21–40 of 45 songs")).toBeVisible();
    await expect(song(21)).toBeVisible();
    await expect(song(1)).toHaveCount(0);
    await expect(page).toHaveURL(/\?page=2$/);
    // The new page starts at its count, below the header that stays at the top.
    const header = (await page.getByRole("banner").boundingBox())!;
    expect((await page.getByText("21–40 of 45 songs").boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
    // Page size and pages share a line, with Next to the right.
    const size = (await page.getByRole("combobox", { name: "Songs per page" }).boundingBox())!;
    const forward = (await next.boundingBox())!;
    expect(forward.x).toBeGreaterThan(size.x + size.width);
    expect(forward.y).toBeLessThan(size.y + size.height);
    // Phones say which page of how many; wider screens have numbers and a last-page step.
    await page.getByRole("button", { name: isMobile ? "Next page" : "Last page" }).click();
    await expect(page.getByText("41–45 of 45 songs")).toBeVisible();
    await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();
    if (isMobile) await expect(page.getByRole("navigation", { name: "Pages of songs" })).toContainText("3 of 3");
    else await expect(page.getByRole("button", { name: "Page 3", exact: true })).toHaveAttribute("aria-current", "page");

    await page.goBack();
    await expect(song(21)).toBeVisible();
    await page.goBack();
    await expect(song(1)).toBeVisible();
    expect(ours).toEqual([]);

    await page.getByRole("combobox", { name: "Songs per page" }).selectOption("50");
    await expect(page.getByText("45 songs", { exact: true }).last()).toBeVisible();
    await expect(song(45)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Pages of songs" })).toHaveCount(0);

    await page.goto(`${writer.path}?page=2&size=10&sort=title_desc`);
    await expect(page.getByText("11–20 of 45 songs")).toBeVisible();
    await expect(song(35)).toBeVisible();
    // Past the end goes to the last page.
    await page.goto(`${writer.path}?page=9`);
    await expect(song(45)).toBeVisible();
    await expect(page).toHaveURL(/\?page=3$/);
  } finally {
    await writer.remove();
  }
});

test("a visitor narrows a long list with its filters, and the counts follow", async ({ page, isMobile }) => {
  const writer = await makeSongwriter();
  const song = (n: number) => page.getByText(title(n, writer.s), { exact: true });
  const filters = page.getByRole("complementary", { name: "Filters" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await openPage(page, `${writer.path}?page=2`);
    await expect(song(21)).toBeVisible();
    if (isMobile) {
      await expect(filters.getByRole("button", { name: /^Folk/ })).toBeHidden();
      await filters.getByRole("button", { name: "Filters" }).click();
    }
    await expect(filters.getByRole("button", { name: "Folk 30" })).toBeVisible();
    // Gospel is a kind of Sacred, so it opens from there.
    await filters.getByRole("button", { name: "Show kinds of Sacred" }).click();
    await filters.getByRole("button", { name: "Gospel 15" }).click();
    await expect(page.getByText("15 songs", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\?(filters=open&)?genre=Gospel$/);
    // The genre's own counts stay; the others count only its songs.
    await expect(filters.getByRole("button", { name: "Folk 30" })).toBeVisible();
    // On a phone only the first two sections start open.
    if (isMobile) await filters.getByRole("button", { name: "Vibe" }).click();
    await expect(filters.getByRole("button", { name: "Ballad 3" })).toBeVisible();
    await filters.getByRole("button", { name: "Ballad 3" }).click();
    await expect(page.getByText("3 songs", { exact: true })).toBeVisible();
    // The seeded pages are too short for the filter column and page numbers, so pages.spec.ts can't check them.
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).disableRules(["color-contrast"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
    if (isMobile) await filters.getByRole("button", { name: "Show 3 songs" }).click();
    await expect(song(35)).toBeVisible();
    await expect(song(36)).toHaveCount(0);

    // The filters stay put however few songs are left, and each comes off by its chip.
    await expect(filters).toBeVisible();
    await page.getByRole("button", { name: "Remove filter Ballad" }).click();
    await expect(song(36)).toBeVisible();
    await page.reload();
    await expect(page.getByText("15 songs", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Remove filter Gospel" }).click();
    await expect(page.getByText("1–20 of 45 songs")).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await writer.remove();
  }
});

test("a visitor finds a filter by name, and lists filters A–Z", async ({ page, isMobile }) => {
  const writer = await makeSongwriter();
  const filters = page.getByRole("complementary", { name: "Filters" });
  const vibes = filters.getByRole("button", { name: /^(Ballad|Banger) \d+$/ });
  try {
    await openPage(page, isMobile ? `${writer.path}?filters=open` : writer.path);
    const find = await hydrated(filters.getByRole("searchbox", { name: "Find a filter" }));
    if (isMobile) await filters.getByRole("button", { name: "Vibe" }).click();
    await expect(vibes).toHaveText([/Banger/, /Ballad/]);
    await filters.getByRole("button", { name: "A–Z" }).click();
    await expect(vibes).toHaveText([/Ballad/, /Banger/]);

    await find.fill("zither");
    await expect(filters.getByText("No filter matches “zither”.")).toBeVisible();
    // Gospel is tucked under Sacred, so typing is the quick way to it.
    await find.fill("gos");
    await filters.getByRole("list", { name: "Matching filters" }).getByRole("button", { name: "Gospel · Genre 15" }).click();
    await expect(page.getByText("15 songs", { exact: true })).toBeVisible();
    await expect(find).toHaveValue("");
  } finally {
    await writer.remove();
  }
});

test("paging shows every song once, even when their order changes on the way", async ({ page, freshMember }) => {
  const writer = await makeSongwriter();
  const cards = page.getByRole("main").locator('a[aria-label^="Kelp Song"]');
  const titles = () => cards.evaluateAll((links) => links.map((a) => a.getAttribute("aria-label")!));
  try {
    await openPage(page, writer.path);
    const next = await hydrated(page.getByRole("button", { name: "Next page" }));
    await expect(cards).toHaveCount(20);
    const seen = await titles();
    // Songs from pages 2 and 3 become the best known, after page 1 was drawn.
    await admin.from("user_songs").insert([30, 41, 44].map((n) => ({ user_id: freshMember.id, song_id: writer.idOf(n), confidence: "lead" })));
    for (const label of ["21–40 of 45 songs", "41–45 of 45 songs"]) {
      await next.click();
      await expect(page.getByText(label)).toBeVisible();
      seen.push(...(await titles()));
    }
    expect([...seen].sort()).toEqual(Array.from({ length: COUNT }, (_, i) => title(i + 1, writer.s)));
  } finally {
    await writer.remove();
  }
});

test("Back from a song returns to it, on a later page too", async ({ page }) => {
  const writer = await makeSongwriter();
  const song = page.getByRole("link", { name: title(38, writer.s) }).first();
  try {
    await openPage(page, `${writer.path}?page=2`);
    await song.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);
    await song.click();
    await expect(page).toHaveURL(/\/songs\//);
    await expect(page.getByRole("heading", { name: title(38, writer.s) })).toBeVisible();
    await page.goBack();
    await expect(page.getByText("21–40 of 45 songs")).toBeVisible();
    await expect(song).toBeInViewport();
  } finally {
    await writer.remove();
  }
});

test("a card's link to the page it's on starts that page again", async ({ page }) => {
  const writer = await makeSongwriter();
  // Cards link an artist by name, so a name that is its own slug links straight to its page.
  const name = `kelpduo-${writer.s}`;
  const { data: artist } = await admin.from("artists").insert({ name }).select("id").single();
  try {
    // With no writer, a card names who recorded the song.
    await admin.from("song_composers").delete().in("song_id", Array.from({ length: COUNT }, (_, i) => writer.idOf(i + 1)));
    await admin.from("song_recording_artists").insert(Array.from({ length: COUNT }, (_, i) => ({ song_id: writer.idOf(i + 1), artist_id: artist!.id, position: 0 })));
    await openPage(page, `/artists/${name}`);
    await (await hydrated(page.getByRole("button", { name: "Next page" }))).click();
    await expect(page.getByText("21–40 of 45 songs")).toBeVisible();
    await page.getByRole("main").getByRole("link", { name, exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`/artists/${name}$`));
    await expect(page.getByText("1–20 of 45 songs")).toBeVisible();
  } finally {
    await writer.remove();
    await admin.from("artists").delete().eq("id", artist!.id);
  }
});

test("the keyboard keeps its place when filters and page sizes change", async ({ page, isMobile }) => {
  const writer = await makeSongwriter();
  const filters = page.getByRole("complementary", { name: "Filters" });
  try {
    await openPage(page, isMobile ? `${writer.path}?filters=open` : writer.path);
    const find = await hydrated(filters.getByRole("searchbox", { name: "Find a filter" }));
    await find.fill("gos");
    await filters.getByRole("button", { name: "Gospel · Genre 15" }).press("Enter");
    await expect(page.getByText("15 songs", { exact: true })).toBeVisible();
    await expect(find).toBeFocused();
    await page.getByRole("button", { name: "Remove filter Gospel" }).press("Enter");
    await expect(page.getByText("1–20 of 45 songs")).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-busy"))).toBe("false");

    const size = page.getByRole("combobox", { name: "Songs per page" });
    await size.focus();
    await size.selectOption("10");
    await expect(page.getByText("1–10 of 45 songs")).toBeVisible();
    await expect(size).toBeFocused();
  } finally {
    await writer.remove();
  }
});

test("a visitor narrows a list by year, and clearing it just after typing keeps it clear", async ({ page, isMobile }) => {
  const writer = await makeSongwriter();
  const from = page.getByRole("textbox", { name: "From year" });
  try {
    await openPage(page, isMobile ? `${writer.path}?filters=open` : writer.path);
    if (isMobile) await expect(from).toBeVisible();
    await (await hydrated(from)).fill("1941");
    await expect(page.getByText("5 songs", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/yrMin=1941/);
    await page.getByRole("textbox", { name: "To year" }).fill("1942");
    await page.getByRole("button", { name: /^Remove filter 1941/ }).click();
    await expect(page.getByText("1–20 of 45 songs")).toBeVisible();
    await expect(from).toHaveValue("");
    // Longer than the pause that applies what was typed.
    await page.waitForTimeout(800);
    await expect(page).not.toHaveURL(/yrM/);

    // The wrong way round is the same years.
    await from.fill("1942");
    await page.getByRole("textbox", { name: "To year" }).fill("1940");
    await expect(page.getByText("3 songs", { exact: true })).toBeVisible();
  } finally {
    await writer.remove();
  }
});

test("words sung to several melodies count once, in the page's header and in its list", async ({ page }) => {
  await openPage(page, "/people/ada-whitcombe");
  const header = (await page.getByRole("main").getByText(/^\d+ songs?( ·.*)?$/).first().textContent())!.match(/^\d+ songs?/)![0];
  await expect(page.getByRole("main").getByText(header, { exact: true }).last()).toHaveAttribute("aria-live", "polite");
});

test("Hide my songs works across pages, and drops a song as it's added", async ({ page, freshMember }) => {
  const writer = await makeSongwriter();
  const song = (n: number) => page.getByText(title(n, writer.s), { exact: true });
  try {
    await admin.from("user_songs").insert([1, 2, 30].map((n) => ({ user_id: freshMember.id, song_id: writer.idOf(n), confidence: "lead" })));
    await openPage(page, writer.path);
    await page.getByRole("checkbox", { name: "Hide my songs" }).check();
    await expect(page.getByText("1–20 of 42 songs")).toBeVisible();
    await expect(song(1)).toHaveCount(0);
    await expect(song(3)).toBeVisible();

    await page.getByRole("button", { name: "Want to learn it" }).first().click();
    await expect(page.getByText("1–20 of 41 songs")).toBeVisible();
    await expect(song(3)).toHaveCount(0);
  } finally {
    await writer.remove();
  }
});

test("a song that can't be added says so, and adding it again clears the message", async ({ page, freshMember }) => {
  const writer = await makeSongwriter();
  const message = page.getByText("Couldn't save that. Please try again.");
  const add = page.getByRole("button", { name: "Want to learn it" }).last();
  try {
    await openPage(page, writer.path);
    await hydrated(add);
    await page.route("**/rest/v1/user_songs*", (route) => (route.request().method() === "POST" ? route.abort() : route.fallback()));
    await add.click();
    await expect(message).toBeInViewport();
    await page.unroute("**/rest/v1/user_songs*");
    await add.click();
    await expect(message).toHaveCount(0);
    await expect.poll(async () => (await admin.from("user_songs").select("song_id", { count: "exact", head: true }).eq("user_id", freshMember.id)).count).toBe(1);
  } finally {
    await writer.remove();
  }
});

test("a list that can't load says so, and Try again loads it", async ({ page }) => {
  const writer = await makeSongwriter();
  try {
    await openPage(page, writer.path);
    const next = await hydrated(page.getByRole("button", { name: "Next page" }));
    await page.route("**/rest/v1/rpc/browse_songs*", (route) => route.abort());
    await next.click();
    await expect(page.getByText("Could not load songs.")).toBeVisible();
    await expect(page.getByText(/ of 45 songs/)).toHaveCount(0);
    await page.unroute("**/rest/v1/rpc/browse_songs*");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("21–40 of 45 songs")).toBeVisible();
  } finally {
    await writer.remove();
  }
});
