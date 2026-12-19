import { randomUUID } from "node:crypto";
import { authFile, expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

async function prayerId(slug: string) {
  const { data } = await admin.from("prayers").select("id").eq("slug", slug).single();
  return data!.id as string;
}

test("a prayer's page lists the songs that sing it or follow it, and their cards credit the words to the prayer", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  // Prayer pages are cached, so the test makes its own prayer, under Canticles.
  const name = `Vesper Hymn ${s}`;
  const { data: prayer } = await admin.from("prayers")
    .insert({ name, slug: "x", tradition: "christian", parent_id: await prayerId("canticles") }).select("id, slug").single();
  const teDeum = prayer!.id;
  const { data: text } = await admin.from("texts").insert({ title: `Evensong Praise ${s}`, slug: "x", kind: "liturgy" }).select("id").single();
  const { data: people } = await admin.from("people").insert([{ name: `Oriel Vance ${s}` }, { name: `Wren Hollis ${s}` }]).select("id, name");
  const composer = people!.find((p) => p.name.startsWith("Oriel"))!;
  const poet = people!.find((p) => p.name.startsWith("Wren"))!;
  const { data: songs } = await admin.from("songs").insert([
    { title: `Evensong Praise ${s}`, text_id: text!.id },
    { title: `Holy Lantern ${s}` },
  ]).select("id, title, slug");
  const sung = songs!.find((x) => x.title.startsWith("Evensong"))!;
  const after = songs!.find((x) => x.title.startsWith("Holy"))!;
  try {
    await admin.from("text_sources").insert({ text_id: text!.id, corpus: "liturgy", relation: "quoted", prayer_id: teDeum });
    await admin.from("song_sources").insert({ song_id: after.id, corpus: "liturgy", relation: "paraphrase", prayer_id: teDeum });
    await admin.from("song_composers").insert([{ song_id: sung.id, person_id: composer.id }, { song_id: after.id, person_id: composer.id }]);
    await admin.from("song_lyricists").insert({ song_id: after.id, person_id: poet.id });

    await openPage(page, `/prayers/${prayer!.slug}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(main.getByRole("link", { name: "Canticles" })).toBeVisible();
    await expect(main).toContainText(`Evensong Praise ${s}`);
    await expect(main).toContainText(`Words: ${name} · Music: O. Vance ${s}`);
    await expect(main).toContainText(`Holy Lantern ${s}`);
    await expect(main).toContainText(`After the ${name}`);

    await openPage(page, `/songs/${sung.slug}`);
    await expect(page.getByRole("main").getByRole("link", { name }).first()).toHaveAttribute("href", `/prayers/${prayer!.slug}`);
  } finally {
    await admin.from("songs").delete().in("id", songs!.map((x) => x.id));
    await admin.from("texts").delete().eq("id", text!.id);
    await admin.from("people").delete().in("id", people!.map((p) => p.id));
    await admin.from("prayers").delete().eq("id", prayer!.id);
  }
});

test.describe("as a song editor", () => {
  test.use({ storageState: authFile("editor") });

  test("a song editor names the prayer a song sings and marks who added words of their own", async ({ page }) => {
    const s = randomUUID().slice(0, 8);
    const { data: person } = await admin.from("people").insert({ name: `Tamsin Reed ${s}` }).select("id").single();
    const { data: song } = await admin.from("songs").insert({ title: `Peace Above ${s}` }).select("id").single();
    try {
      await admin.from("song_composers").insert({ song_id: song!.id, person_id: person!.id });
      await admin.from("song_lyricists").insert({ song_id: song!.id, person_id: person!.id });
      await openPage(page, `/song-editor/songs/${song!.id}`);
      await (await hydrated(page.getByRole("button", { name: "liturgy" }))).click();
      await page.getByRole("combobox", { name: "Prayer" }).selectOption({ label: "  Kaddish" });
      await page.getByRole("button", { name: "Add source" }).click();
      await expect(page.getByRole("button", { name: "Remove Kaddish" })).toBeVisible();
      await page.getByRole("checkbox", { name: `Tamsin Reed ${s} added words` }).check();
      await page.getByRole("button", { name: "Save", exact: true }).first().click();

      await expect.poll(async () => (await admin.from("song_sources").select("prayers(slug)").eq("song_id", song!.id)).data)
        .toEqual([{ prayers: { slug: "kaddish" } }]);
      await expect.poll(async () => (await admin.from("song_lyricists").select("part").eq("song_id", song!.id)).data)
        .toEqual([{ part: "added" }]);
    } finally {
      await admin.from("songs").delete().eq("id", song!.id);
      await admin.from("people").delete().eq("id", person!.id);
    }
  });

  test("a song editor adds a prayer to a group, describes it, and reaches its editor from its page", async ({ page }) => {
    const name = `Evening Canticle ${randomUUID().slice(0, 8)}`;
    try {
      await openPage(page, "/song-editor/prayers");
      await (await hydrated(page.getByLabel("Name"))).fill(name);
      await page.getByLabel("Tradition").selectOption("christian");
      await page.getByLabel("Part of").selectOption({ label: "Canticles" });
      await page.getByRole("button", { name: "New prayer" }).click();

      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await page.getByLabel("About it (shown on its page)").fill("Sung at the close of evening prayer.");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("Saved")).toBeVisible();

      const { data } = await admin.from("prayers").select("slug, tradition, notes, parent:parent_id(slug)").eq("name", name).single();
      expect(data).toMatchObject({ tradition: "christian", notes: "Sung at the close of evening prayer.", parent: { slug: "canticles" } });

      await openPage(page, `/prayers/${data!.slug}`);
      await expect(page.getByText("Sung at the close of evening prayer.")).toBeVisible();
      await (await hydrated(page.getByRole("link", { name: "Edit", exact: true }))).click();
      await expect(page).toHaveURL(`/song-editor/prayers/${data!.slug}`);

      page.once("dialog", (d) => d.accept());
      await page.getByRole("button", { name: "Delete this prayer" }).click();
      await expect(page).toHaveURL("/song-editor/prayers");
      await expect.poll(async () => (await admin.from("prayers").select("id").eq("name", name)).data?.length).toBe(0);
    } finally {
      await admin.from("prayers").delete().eq("name", name);
    }
  });
});
