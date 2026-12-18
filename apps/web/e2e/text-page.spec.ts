import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// Text pages are cached, so each test makes its own text.
async function makeText(title: string) {
  const { data } = await admin.from("texts").insert({ title, slug: "x", kind: "liturgy" }).select("id, slug").single();
  return data!;
}

test("a visitor reads a text's words in each version, and sees each setting with who wrote its music", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  const text = await makeText(`Lantern Psalm ${s}`);
  const { data: person } = await admin.from("people").insert({ name: `Nessa Calder ${s}` }).select("id").single();
  try {
    await admin.from("text_versions").insert([
      { text_id: text.id, kind: "original", language: "he", body: "שָׁלוֹם עַל הַנָּמֵל", license: "public_domain", source: "A harbour siddur" },
      { text_id: text.id, kind: "transliteration", language: "he", body: "Shalom al hanamel\n\nSecond verse", license: "singjam" },
      { text_id: text.id, kind: "translation", language: "en", body: [1, 2, 3, 4, 5, 6].map((n) => `Peace upon the harbour ${n}\nand on the boats`).join("\n\n"), license: "cc0" },
    ]);
    const { data: song } = await admin.from("songs").insert({ title: `Lantern Psalm ${s}`, text_id: text.id }).select("id").single();
    await admin.from("song_composers").insert({ song_id: song!.id, person_id: person!.id });

    await openPage(page, `/texts/${text.slug}`);
    await expect(page.getByRole("tab", { name: "Transliteration" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Shalom al hanamel")).toBeVisible();
    await expect(page.getByText("Transliterated by SingJam")).toBeVisible();
    await page.getByRole("tab", { name: "Hebrew" }).click();
    await expect(page.getByText("שָׁלוֹם עַל הַנָּמֵל")).toBeVisible();
    await expect(page.getByText("A harbour siddur · Public domain")).toBeVisible();
    await page.getByRole("tab", { name: "English" }).click();
    await expect(page.getByText("Peace upon the harbour 1")).toBeVisible();
    await expect(page.getByText("Peace upon the harbour 6")).toBeHidden();
    await page.getByRole("button", { name: "Show all 6 verses" }).click();
    await expect(page.getByText("Peace upon the harbour 6")).toBeVisible();
    await page.getByRole("button", { name: "Show fewer verses" }).click();
    await expect(page.getByText("Peace upon the harbour 6")).toBeHidden();

    await expect(page.getByRole("main")).toContainText("1 setting");
    await expect(page.getByRole("link", { name: "Edit", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: `Lantern Psalm ${s}`, exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: `N. Calder ${s}` })).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("text_id", text.id);
    await admin.from("texts").delete().eq("id", text.id);
    await admin.from("people").delete().eq("id", person!.id);
  }
});

test("a member adds another setting from the text's page, with who wrote it as a hint", async ({ page, freshMember }) => {
  const s = freshMember.id.slice(0, 8);
  const text = await makeText(`Beacon Prayer ${s}`);
  try {
    await admin.from("songs").insert({ title: `Beacon Prayer ${s}`, text_id: text.id, display_artist: `Harbour Choir ${s}` });
    await openPage(page, `/texts/${text.slug}`);
    await page.getByRole("button", { name: "Add another setting" }).click();
    const add = page.getByRole("button", { name: "Add this setting" });
    await page.getByLabel("Link to a recording").fill("not a link");
    await expect(add).toBeDisabled();
    await page.getByLabel("Link to a recording").fill("https://youtu.be/dQw4w9WgXcQ");
    await page.getByLabel("Who wrote the music?").fill(`Ada Fenn ${s}`);
    await page.getByLabel("Who sings it?").fill(`Lighthouse Singers ${s}`);
    await add.click();

    await expect(page).toHaveURL(/\/songs\//);
    const { data } = await admin.from("songs").select("title, display_artist, add_hints, song_recording_artists(youtube_url)").eq("text_id", text.id).neq("display_artist", `Harbour Choir ${s}`).single();
    expect(data).toMatchObject({
      title: `Beacon Prayer ${s}`,
      display_artist: `Lighthouse Singers ${s}`,
      add_hints: { other_tune: true, writers: `Ada Fenn ${s}` },
      song_recording_artists: [{ youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }],
    });
  } finally {
    await admin.from("songs").delete().eq("text_id", text.id);
    await admin.from("texts").delete().eq("id", text.id);
  }
});

test("a songwriter's page shows words they wrote once, with each melody they're sung to", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  const text = await makeText(`Tidewater Hymn ${s}`);
  const { data: poet } = await admin.from("people").insert({ name: `Ione Marsh ${s}` }).select("id, slug").single();
  const { data: songs } = await admin.from("songs").insert([
    { title: `Tidewater Hymn ${s}`, text_id: text.id, display_artist: `Quay Singers ${s}` },
    { title: `Tidewater Hymn ${s}`, text_id: text.id, display_artist: `Ferry Choir ${s}` },
  ]).select("id");
  try {
    await admin.from("song_lyricists").insert(songs!.map((x) => ({ song_id: x.id, person_id: poet!.id })));
    await openPage(page, `/people/${poet!.slug}`);
    await expect(page.getByRole("main")).toContainText("1 song");
    await expect(page.getByRole("link", { name: `Tidewater Hymn ${s}`, exact: true })).toHaveCount(1);
    await expect(page.getByText("Words · sung to")).toBeVisible();
    await expect(page.getByRole("link", { name: `Quay Singers ${s}` })).toBeVisible();
    await expect(page.getByRole("link", { name: `Ferry Choir ${s}` })).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("text_id", text.id);
    await admin.from("texts").delete().eq("id", text.id);
    await admin.from("people").delete().eq("id", poet!.id);
  }
});
