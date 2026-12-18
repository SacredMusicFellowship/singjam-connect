import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// The add form sits below /search's song list, which loads another page each
// time its end scrolls into view. Each page pushes the form down, so a click
// aimed at it can land on a song card. Scroll the full list in first.
async function openAddForm(page: Page, path = "/search") {
  await openPage(page, path);
  if (path === "/search") {
    const end = page.getByText(/^All \d+ songs shown$/);
    await expect(async () => {
      await page.getByText("Loading more…").or(end).scrollIntoViewIfNeeded({ timeout: 2_000 });
      await expect(end).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
  }
  await page.getByRole("button", { name: "Add a missing song" }).click();
  await expect(page.getByPlaceholder("e.g. Proud Mary")).toBeVisible();
}

test("what a member searched for fills in the missing song's title", async ({ page, freshMember }) => {
  const searched = `harbour lullaby ${freshMember.id.slice(0, 8)}`;
  await openAddForm(page, `/search?q=${encodeURIComponent(searched)}`);
  await expect(page.getByPlaceholder("e.g. Proud Mary")).toHaveValue(searched);
});

test("ticking a hymn asks for its tune, and the writers typed go in as a hint", async ({ page, freshMember }) => {
  const title = `Harbour Carol ${freshMember.id.slice(0, 8)}`;
  try {
    await openAddForm(page);
    await page.getByPlaceholder("e.g. Proud Mary").fill(title);
    await expect(page.getByLabel("Recording artist")).toBeVisible();
    await expect(page.getByLabel("Tune name")).toHaveCount(0);
    const hymn = page.getByRole("checkbox", { name: "A hymn" });
    await hymn.click();
    await expect(hymn).toHaveAttribute("aria-checked", "true");
    await page.getByLabel("Tune name").fill("Harbour Lights");
    await page.getByLabel("Songwriters or composers").fill("Marisol Penhallow");
    await page.getByRole("button", { name: "Look up" }).click();

    await expect(page.getByText("Is this the song?")).toBeVisible();
    await page.getByLabel("How does it start?").fill("Lights along the harbour, shining through the night");
    await page.getByRole("button", { name: "Yes, that's the song — add it" }).click();

    await expect(page).toHaveURL(/\/songs\//);
    const { data } = await admin.from("songs").select("add_hints, first_line, song_composers(person_id)").eq("title", title).single();
    expect(data).toEqual({
      add_hints: {
        kinds: ["hymn"],
        hymn_tune: "Harbour Lights",
        writers: "Marisol Penhallow",
        first_line: "Lights along the harbour, shining through the night",
      },
      first_line: null,
      song_composers: [],
    });
  } finally {
    await admin.from("songs").delete().eq("title", title);
  }
});

test("a member can name the performer of a pasted video and save it as a version", async ({ page, freshMember }) => {
  const title = `Harbour Zikr ${freshMember.id.slice(0, 8)}`;
  const performer = `Mara Quill ${freshMember.id.slice(0, 8)}`;
  try {
    await openAddForm(page);
    await page.getByPlaceholder("e.g. Proud Mary").fill(title);
    await page.getByRole("checkbox", { name: "From a faith community" }).click();
    await page.getByRole("checkbox", { name: "Traditional or folk" }).click();
    const tradition = page.getByLabel("Which tradition?");
    await tradition.fill("Zzyzx");
    await expect(page.getByText("Nothing in our list matches “Zzyzx”.")).toBeVisible();
    await tradition.fill("Suf");
    await page.getByRole("button", { name: "Sufi", exact: true }).click();
    await expect(page.getByRole("button", { name: "Remove Sufi" })).toBeVisible();
    await page.getByLabel("Link to a recording or score").fill("https://youtu.be/abcdefghijk");
    await page.getByRole("button", { name: "Look up" }).click();

    await expect(page.locator('iframe[src="https://www.youtube.com/embed/abcdefghijk"]')).toBeVisible();
    await page.getByLabel("Who sings it?").fill(performer);
    await page.getByRole("button", { name: "Yes, that's the song — add it" }).click();

    await expect(page).toHaveURL(/\/songs\//);
    const { data } = await admin.from("songs").select("add_hints, song_recording_artists(youtube_url, youtube_ok, artists(name))").eq("title", title).single();
    expect(data).toEqual({
      add_hints: { kinds: ["traditional", "community"], community: "Sufi", version_url: "https://youtu.be/abcdefghijk" },
      song_recording_artists: [{
        youtube_url: "https://www.youtube.com/watch?v=abcdefghijk",
        youtube_ok: true,
        artists: { name: performer },
      }],
    });
  } finally {
    await admin.from("songs").delete().eq("title", title);
    await admin.from("artists").delete().eq("name", performer);
  }
});

test("a misspelled artist is corrected to the one in the library, not added again", async ({ page, freshMember }) => {
  const title = `Harbour Reel ${freshMember.id.slice(0, 8)}`;
  try {
    await openAddForm(page);
    await page.getByPlaceholder("e.g. Proud Mary").fill(title);
    await page.getByPlaceholder("e.g. Creedence Clearwater Revival").fill("Delphine Arowood");
    await page.getByRole("button", { name: "Look up" }).click();

    await expect(page.getByText("· Delphine Arrowood")).toBeVisible();
    await expect(page.getByText("You typed “Delphine Arowood”.")).toBeVisible();
    await page.getByRole("button", { name: "Yes, that's the song — add it" }).click();

    await expect(page).toHaveURL(/\/songs\//);
    const { data } = await admin.from("songs").select("display_artist, song_recording_artists(artists(name))").eq("title", title).single();
    expect(data?.display_artist).toBe("Delphine Arrowood");
    expect(data?.song_recording_artists).toEqual([{ artists: { name: "Delphine Arrowood" } }]);
    const { count } = await admin.from("artists").select("id", { count: "exact", head: true }).eq("name", "Delphine Arowood");
    expect(count).toBe(0);
  } finally {
    await admin.from("songs").delete().eq("title", title);
  }
});

test("an artist nobody knows gets a spelling warning before it's added", async ({ page, freshMember }) => {
  await openAddForm(page);
  await page.getByPlaceholder("e.g. Proud Mary").fill(`Harbour Waltz ${freshMember.id.slice(0, 8)}`);
  await page.getByPlaceholder("e.g. Creedence Clearwater Revival").fill("Zephyrine Quillfeather");
  const lookUp = page.getByRole("button", { name: "Look up" });
  const warning = page.getByText("We couldn't find “Zephyrine Quillfeather” on Spotify or in our library. Check the spelling before adding.");
  await expect(async () => {
    if (await lookUp.isVisible()) await lookUp.click();
    await expect(warning).toBeVisible({ timeout: 5_000 });
  }).toPass({ timeout: 30_000 });
});

test("a member adds another tune of words we already have, with a recording of it", async ({ page, freshMember }) => {
  const s = freshMember.id.slice(0, 8);
  const title = `Harbour Hymn ${s}`;
  const { data: text } = await admin.from("texts").insert({ title, slug: "x", kind: "hymn" }).select("id").single();
  const { data: tune } = await admin.from("tunes").insert({ name: `Beacon ${s}`, slug: "x" }).select("id").single();
  try {
    await admin.from("songs").insert({ title, text_id: text!.id, tune_id: tune!.id });
    await openAddForm(page);
    await page.getByPlaceholder("e.g. Proud Mary").fill(title);
    const lookUp = page.getByRole("button", { name: "Look up" });
    const question = page.getByText("is already in the library. Which tune do you sing it to?");
    await expect(async () => {
      if (await lookUp.isVisible()) await lookUp.click();
      await expect(question).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByText(`Beacon ${s}`)).toBeVisible();
    await page.getByRole("button", { name: "I sing it to a different tune" }).click();
    const add = page.getByRole("button", { name: "Add this tune" });
    await page.getByLabel("Link to a recording of your tune").fill("not a link");
    await expect(add).toBeDisabled();
    await page.getByLabel("Link to a recording of your tune").fill("https://youtu.be/dQw4w9WgXcQ");
    await page.getByLabel("Tune name").fill(`Westerly ${s}`);
    await add.click();

    await expect(page).toHaveURL(/\/songs\//);
    const { data } = await admin.from("songs").select("tune_id, song_recording_artists(youtube_url), add_hints").eq("text_id", text!.id).is("tune_id", null).single();
    expect(data).toEqual({
      tune_id: null,
      song_recording_artists: [{ youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }],
      add_hints: { other_tune: true, tune: `Westerly ${s}` },
    });
  } finally {
    await admin.from("songs").delete().eq("text_id", text!.id);
    await admin.from("tunes").delete().eq("id", tune!.id);
    await admin.from("texts").delete().eq("id", text!.id);
  }
});

test("a setting with no tune name is offered by its composer and recording", async ({ page, freshMember }) => {
  const s = freshMember.id.slice(0, 8);
  const title = `Lantern Prayer ${s}`;
  const { data: text } = await admin.from("texts").insert({ title, slug: "x", kind: "liturgy" }).select("id").single();
  const { data: person } = await admin.from("people").insert({ name: `Nessa Calder ${s}` }).select("id").single();
  const { data: artist } = await admin.from("artists").insert({ name: `Harbour Choir ${s}` }).select("id").single();
  try {
    const { data: song } = await admin.from("songs").insert({ title, text_id: text!.id }).select("id").single();
    await admin.from("song_composers").insert({ song_id: song!.id, person_id: person!.id });
    await admin.from("song_recording_artists").insert({ song_id: song!.id, artist_id: artist!.id, position: 0 });
    await openAddForm(page);
    await page.getByPlaceholder("e.g. Proud Mary").fill(title);
    const lookUp = page.getByRole("button", { name: "Look up" });
    const setting = page.getByText(`Nessa Calder ${s} · Harbour Choir ${s}`);
    await expect(async () => {
      if (await lookUp.isVisible()) await lookUp.click();
      await expect(setting).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByText("Tune not named")).toHaveCount(0);
  } finally {
    await admin.from("songs").delete().eq("text_id", text!.id);
    await admin.from("people").delete().eq("id", person!.id);
    await admin.from("artists").delete().eq("id", artist!.id);
    await admin.from("texts").delete().eq("id", text!.id);
  }
});
