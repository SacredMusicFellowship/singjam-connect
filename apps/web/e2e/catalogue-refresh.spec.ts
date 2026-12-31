import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext } from "@playwright/test";
import { authFile, expect, refs, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// Catalogue pages stay cached until their content changes, or for a week (ENG-284 B4). next dev renders every
// request, so only the production build CI runs can show a page staying cached.
const cached = !!process.env.CI || process.env.E2E_PROD === "1";

const html = async (request: APIRequestContext, path: string) => (await request.get(path)).text();

async function seedSong() {
  const s = randomUUID().slice(0, 8);
  const { data: person } = await admin.from("people").insert({ name: `Orla Fenwick ${s}` }).select("id, slug").single();
  const { data: song } = await admin.from("songs").insert({ title: `Tidewater ${s}`, slug: "x" }).select("id, slug").single();
  await admin.from("song_composers").insert({ song_id: song!.id, person_id: person!.id });
  return {
    s, id: song!.id as string, page: `/songs/${song!.id}`, list: `/people/${person!.slug}`,
    async remove() {
      await admin.from("songs").delete().eq("id", song!.id);
      await admin.from("people").delete().eq("id", person!.id);
    },
  };
}

test.describe("as an admin", () => {
  test.use({ storageState: authFile("admin") });

  test("a song editor's save shows on the song's page and on a list, straight away", async ({ page, request }) => {
    const song = await seedSong();
    try {
      expect(await html(request, song.page)).toContain(`Tidewater ${song.s}`);
      expect(await html(request, song.list)).toContain(`Tidewater ${song.s}`);

      await openPage(page, `/admin/songs/${song.id}`);
      await (await hydrated(page.getByPlaceholder("Song title"))).fill(`Undertow ${song.s}`);
      const refreshed = page.waitForResponse((r) => r.url().endsWith("/api/songs/revalidate"));
      await page.getByRole("button", { name: "Save", exact: true }).first().click();
      expect((await refreshed).status()).toBe(200);

      await expect.poll(() => html(request, song.page)).toContain(`Undertow ${song.s}`);
      await expect.poll(() => html(request, song.list)).toContain(`Undertow ${song.s}`);
    } finally {
      await song.remove();
    }
  });

  test("a change made outside the site shows after Refresh catalogue", async ({ page, request }) => {
    const song = await seedSong();
    try {
      await html(request, song.page);
      await admin.from("songs").update({ first_line: `Down where the tide runs ${song.s}` }).eq("id", song.id);

      await openPage(page, "/admin/songs");
      await (await hydrated(page.getByRole("button", { name: "Refresh catalogue" }))).click();
      await expect(page.getByRole("status").filter({ hasText: /refreshed|up to date|latest/ })).toBeVisible();
      await expect.poll(() => html(request, song.page)).toContain(`Down where the tide runs ${song.s}`);
    } finally {
      await song.remove();
    }
  });

  test("Refresh catalogue says so plainly when the connection drops", async ({ page }) => {
    await page.route("**/api/songs/revalidate", (route) => route.abort());
    await openPage(page, "/admin/songs");
    await (await hydrated(page.getByRole("button", { name: "Refresh catalogue" }))).click();
    await expect(page.getByText("Couldn't refresh the catalogue pages.")).toBeVisible();
  });

  test("a YouTube link check refreshes nothing, and a new link refreshes the song's page", async ({ page, request }) => {
    test.skip(!cached, "next dev doesn't cache pages");
    const song = await seedSong();
    const { data: artist } = await admin.from("artists").insert({ name: `The Mooring ${song.s}` }).select("id").single();
    await admin.from("song_recording_artists").insert({ song_id: song.id, artist_id: artist!.id, position: 0 });
    const recording = (values: object) => admin.from("song_recording_artists").update(values).eq("song_id", song.id).eq("artist_id", artist!.id);
    const refresh = async () => expect((await page.request.post("/api/songs/revalidate")).status()).toBe(200);
    const cacheState = async () => (await request.get(song.page)).headers()["x-nextjs-cache"];
    try {
      await refresh();
      // Tried again if it fails: enough songs added by other tests at the same moment refresh every page.
      await expect(async () => {
        await html(request, song.page);
        await expect.poll(cacheState).toBe("HIT");
        await recording({ youtube_checked_at: new Date().toISOString(), youtube_ok: false });
        await refresh();
        expect(await cacheState()).toBe("HIT");
      }).toPass({ timeout: 20_000 });

      await recording({ youtube_url: "https://www.youtube.com/watch?v=tidewater01", youtube_ok: true });
      await refresh();
      await expect.poll(() => html(request, song.page)).toContain("tidewater01");
    } finally {
      await song.remove();
      await admin.from("artists").delete().eq("id", artist!.id);
    }
  });

  test("a merged song's old address opens the song that replaced it", async ({ page, request }) => {
    test.skip(!cached, "next dev doesn't cache pages");
    const [merged, kept] = [await seedSong(), await seedSong()];
    const { data: old } = await admin.from("songs").select("slug").eq("id", merged.id).single();
    const address = `/songs/${old!.slug}`;
    try {
      expect(await html(request, address)).toContain(`Tidewater ${merged.s}`);
      await admin.from("songs").delete().eq("id", merged.id);
      expect((await admin.from("song_slug_history").upsert({ slug: old!.slug, song_id: kept.id })).error).toBeNull();
      expect((await page.request.post("/api/songs/revalidate")).status()).toBe(200);
      await expect.poll(() => html(request, address)).toContain(`Tidewater ${kept.s}`);
    } finally {
      await merged.remove();
      await kept.remove();
    }
  });
});

test.describe("as a song editor", () => {
  test.use({ storageState: authFile("editor") });

  test("adding a text refreshes the catalogue's pages", async ({ page }) => {
    const title = `Wherry Song ${randomUUID().slice(0, 8)}`;
    try {
      await openPage(page, "/song-editor/texts");
      await (await hydrated(page.getByPlaceholder("Title, e.g. Lecha Dodi"))).fill(title);
      const refreshed = page.waitForResponse((r) => r.url().endsWith("/api/songs/revalidate"));
      await page.getByRole("button", { name: "New text" }).click();
      expect((await refreshed).status()).toBe(200);
      await expect(page).toHaveURL(/\/song-editor\/texts\/wherry-song-/);
    } finally {
      await admin.from("texts").delete().eq("title", title);
    }
  });
});

test("a visitor can't refresh the catalogue", async ({ request }) => {
  expect((await request.post("/api/songs/revalidate")).status()).toBe(401);
});

// The loading skeleton is sent before the song is looked up, so the status is 200 and only noindex
// keeps the address out of search results.
test("a song address nobody has used shows the not-found page and stays out of search results", async ({ page, request }) => {
  const address = `/songs/no-such-song-${randomUUID().slice(0, 8)}`;
  expect(await html(request, address)).toContain('<meta name="robots" content="noindex"/>');
  await page.goto(address);
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page).toHaveTitle("Song not found | SingJam");
});

test("a song stays on the page when the connection drops, and Try again loads the rest", async ({ page }) => {
  test.slow(); // The browser tries a failed read three more times, over about seven seconds.
  const { slug, title } = refs.songs[0];
  await page.route("**/rest/v1/songs*", (route) => route.abort());
  await page.goto(`/songs/${slug}`);
  const problem = page.getByRole("alert").filter({ hasText: "Could not load everything on this page." });
  await expect(problem).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("Song not found.")).toBeHidden();

  await page.unroute("**/rest/v1/songs*");
  await problem.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "I know this song!" }).first()).toBeVisible();
  await expect(problem).toBeHidden();
});

test("a page that fails to load offers another try", async ({ page }) => {
  await page.goto("/500");
  await expect(page.getByRole("heading", { name: "This page couldn't load" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).disableRules("color-contrast").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});
