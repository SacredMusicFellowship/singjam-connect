import { randomUUID } from "node:crypto";
import { authFile, expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

test.use({ storageState: authFile("editor") });

test("the song editor shows where automatic notes came from until someone edits them", async ({ page }) => {
  const { data: song, error } = await admin
    .from("songs")
    .insert({ title: `Notes Source Check ${randomUUID().slice(0, 8)}`, notes: "Written for a harbour festival.", notes_source: "ai" })
    .select("id")
    .single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    await expect(page.getByText("AI-written · not checked")).toBeVisible();

    const notes = await hydrated(page.getByPlaceholder("Any extra context, performance notes, etc."));
    await notes.fill("Checked and rewritten by an editor.");
    await expect(page.getByText("AI-written · not checked")).toBeHidden();
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a review's text, tune and notes are applied, and the notes keep their source when saved", async ({ page }) => {
  const stamp = Date.now();
  const textTitle = `Harbour Carol ${stamp}`;
  const tuneName = `Harbour Light ${stamp}`;
  const notes = "A carol first sung at a harbour festival.";
  const now = new Date().toISOString();
  const empty = { year_written: null, first_line: null, hook: null, composers: [], lyricists: [], primary_recording_year: null, tonality: null, meter: null,
    vibe: null, genres: [], themes: [], cultures: [], forms: [], occasions: [], communities: [], music_culture: null, lyric_culture: null, languages: [],
    productions: [], alternate_titles: [], additional_recordings: [], genius_url: null };
  const { data: song, error } = await admin
    .from("songs")
    .insert({
      title: textTitle,
      enrichment_proposal: {
        requested_at: now, finished_at: now, agreed: ["notes", "text", "tune"], fromWikipedia: [], wikipedia: null, checks: [],
        suggestions: { ...empty, notes, text: { title: textTitle, first_line: "Lights along the harbour", authors: [], url: "https://hymnary.org/text/x" }, tune: { name: tuneName, composers: [] } },
      },
    })
    .select("id")
    .single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    await page.getByRole("button", { name: "Apply 3 suggestions" }).click();
    await expect(page.getByText("AI-written · not checked")).toBeVisible();
    await expect(page.getByText("Linked. Save the song to keep it.")).toHaveCount(2);

    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect.poll(async () => {
      const { data } = await admin.from("songs").select("notes, notes_source, texts(title, first_line, kind), tunes(name)").eq("id", song.id).single();
      return data;
    }).toEqual({ notes, notes_source: "ai", texts: { title: textTitle, first_line: "Lights along the harbour", kind: "hymn" }, tunes: { name: tuneName } });
  } finally {
    const { data } = await admin.from("songs").select("text_id, tune_id").eq("id", song.id).single();
    await admin.from("songs").delete().eq("id", song.id);
    if (data?.text_id) await admin.from("texts").delete().eq("id", data.text_id);
    if (data?.tune_id) await admin.from("tunes").delete().eq("id", data.tune_id);
  }
});

test("suggested alternate titles that can't be saved are named", async ({ page }) => {
  const now = new Date().toISOString();
  const suggestions = { year_written: null, first_line: null, hook: null, composers: [], lyricists: [], primary_recording_year: null, tonality: null, meter: null,
    vibe: null, genres: [], themes: [], cultures: [], forms: [], occasions: [], communities: [], music_culture: null, lyric_culture: null, languages: [],
    productions: [], alternate_titles: ["Ebb and Flow", "The Tide"], additional_recordings: [], genius_url: null };
  const { data: song, error } = await admin
    .from("songs")
    .insert({
      title: `Suggested Title Check ${randomUUID().slice(0, 8)}`,
      enrichment_proposal: { requested_at: now, finished_at: now, agreed: ["alternate_titles"], fromWikipedia: [], wikipedia: null, checks: [], suggestions },
    })
    .select("id")
    .single();
  if (error || !song) throw error;
  try {
    await page.route("**/rest/v1/song_alternate_titles*", (route) =>
      route.request().method() === "POST" ? route.fulfill({ status: 500, json: { message: "The database is busy" } }) : route.continue());
    await openPage(page, `/song-editor/songs/${song.id}`);
    await page.getByRole("button", { name: "Apply 1 suggestion" }).click();
    await expect(page.getByText("Couldn't add the alternate titles “Ebb and Flow”, “The Tide”. Try again below.")).toBeInViewport();
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("the song editor shows where a song's melody and words come from, culture or community, and keeps them on save", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Origin Check ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error || !song) throw error;
  const tag = async (type: string, name: string) => (await admin.from("tags").select("id").eq("type", type).eq("name", name).single()).data!.id;
  const origins = async () => {
    const { data } = await admin.from("song_tags").select("context, tags(name, type)").eq("song_id", song.id).neq("context", "general");
    return (data ?? []).map((r: any) => `${r.context}:${r.tags.type}:${r.tags.name}`).sort();
  };
  try {
    await admin.from("song_tags").insert([
      { song_id: song.id, tag_id: await tag("community", "Sephardi"), context: "music" },
      { song_id: song.id, tag_id: await tag("culture", "Scottish"), context: "lyrics" },
    ]);
    await openPage(page, `/song-editor/songs/${song.id}`);
    await expect(page.getByText("Sephardi · community")).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove Scottish" })).toBeVisible();

    await (await hydrated(page.getByPlaceholder("Any extra context, performance notes, etc."))).fill("Sung at the Shabbat table.");
    const save = page.getByRole("button", { name: "Save", exact: true }).first();
    await save.click();
    await expect.poll(async () => (await admin.from("songs").select("notes").eq("id", song.id).single()).data?.notes).toBe("Sung at the Shabbat table.");
    expect(await origins()).toEqual(["lyrics:culture:Scottish", "music:community:Sephardi"]);

    // Saving moves the editor to the song's slug and remounts it, which would wipe
    // anything typed before it lands.
    const { data: saved } = await admin.from("songs").select("slug").eq("id", song.id).single();
    await expect(page).toHaveURL(new RegExp(`/song-editor/songs/${saved!.slug}$`));
    await (await hydrated(page.getByRole("button", { name: "Remove Sephardi" }))).click();
    await page.getByRole("textbox", { name: /Where the melody comes from/ }).fill("Ashken");
    await page.getByRole("button", { name: "Ashkenazi · community" }).click();
    await save.click();
    await expect.poll(origins).toEqual(["lyrics:culture:Scottish", "music:community:Ashkenazi"]);
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("the recording artist picker offers the artist a misspelling means before creating a new one", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Picker Check ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    const search = await hydrated(page.getByPlaceholder("Search recording artists…"));
    await search.fill("Delphine Arowood");
    const options = page.locator("li button");
    await expect(options.first()).toHaveText("Delphine Arrowood");
    await expect(page.getByRole("button", { name: /Create "Delphine Arowood"/ })).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a new recording artist typed in lower case is added with capitals", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Picker Check ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error || !song) throw error;
  const surname = randomUUID().replace(/[^a-f]/g, "").padEnd(8, "e").slice(0, 8);
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    const search = await hydrated(page.getByPlaceholder("Search recording artists…"));
    await search.fill(`mara ${surname}`);
    await page.getByRole("button", { name: `Create "mara ${surname}"` }).click();
    await expect(page.getByText(`Mara ${surname[0].toUpperCase()}${surname.slice(1)}`)).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a song editor links a score from an allowed site, and the song shows it in place of chords", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Score Check ${randomUUID().slice(0, 8)}` }).select("id, slug").single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    const score = await hydrated(page.getByPlaceholder(/dilbeyti\.com/));
    const save = page.getByRole("button", { name: "Save", exact: true }).first();

    await score.fill("https://drive.google.com/file/d/abc/view");
    await save.click();
    await expect(page.getByText("Score links need to be a Dil Beyti, Hymnary, IMSLP, CPDL or MuseScore page, or a PDF.")).toBeVisible();

    await score.fill("https://dilbeyti.com/en/besteler/690");
    await page.getByPlaceholder("A translation of the words elsewhere").fill("https://example.org/translations/bakip-cemal");
    await save.click();
    await expect.poll(async () => {
      const { data } = await admin.from("songs").select("score_url, translation_url").eq("id", song.id).single();
      return data;
    }).toEqual({ score_url: "https://dilbeyti.com/en/besteler/690", translation_url: "https://example.org/translations/bakip-cemal" });

    await openPage(page, `/songs/${song.slug}`);
    await expect(page.getByRole("link", { name: "Score" }).first()).toHaveAttribute("href", "https://dilbeyti.com/en/besteler/690");
    await expect(page.getByRole("link", { name: "Dil Beyti ↗" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Translation" })).toHaveAttribute("href", "https://example.org/translations/bakip-cemal");
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a song editor sets a song's maqam and usul, one of each", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Maqam Check ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    const maqam = await hydrated(page.getByPlaceholder("Search maqams, ragas, modes…"));
    await maqam.fill("Hica");
    await page.getByRole("button", { name: "Hicaz", exact: true }).click();
    await maqam.fill("Ras");
    await page.getByRole("button", { name: "Rast", exact: true }).click();
    const usul = page.getByPlaceholder("Search usuls and rhythms…");
    await usul.fill("Düy");
    await page.getByRole("button", { name: "Düyek", exact: true }).click();

    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect.poll(async () => {
      const { data } = await admin.from("song_tags").select("tags(name, type)").eq("song_id", song.id);
      return (data ?? []).map((r: any) => `${r.tags.type}:${r.tags.name}`).sort();
    }).toEqual(["mode:Rast", "rhythm:Düyek"]);
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a song editor adds a psalm to a song, and it shows on the song and on the psalm's page", async ({ page }) => {
  const title = `Hills Check ${randomUUID().slice(0, 8)}`;
  const { data: song, error } = await admin.from("songs").insert({ title }).select("id, slug").single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    await (await hydrated(page.getByLabel("Scripture reference"))).fill("ps 121:1-2");
    await page.getByRole("button", { name: "Add source" }).click();
    await expect(page.getByRole("button", { name: "Remove Psalm 121:1–2" })).toBeVisible();

    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect.poll(async () => (await admin.from("song_sources").select("corpus, book, chapter_start, verse_start, verse_end, relation").eq("song_id", song.id)).data)
      .toEqual([{ corpus: "tanakh", book: "Psalms", chapter_start: 121, verse_start: 1, verse_end: 2, relation: "quoted" }]);

    await openPage(page, `/songs/${song.slug}`);
    await expect(page.getByRole("link", { name: "Psalm 121:1–2" })).toHaveAttribute("href", "/scripture/psalms/121");

    await openPage(page, "/scripture/psalms/121");
    await expect(page.getByRole("link", { name: title }).first()).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("the text picker finds a text by the scripture it sets", async ({ page }) => {
  const stamp = randomUUID().slice(0, 8);
  const { data: text, error } = await admin.from("texts").insert({ title: `Harbour Psalm Text ${stamp}`.replace("Psalm ", ""), kind: "hymn" }).select("id, title").single();
  if (error || !text) throw error;
  const { data: song } = await admin.from("songs").insert({ title: `Picker Psalm ${stamp}` }).select("id").single();
  try {
    await admin.from("text_sources").insert({ text_id: text.id, corpus: "tanakh", book: "Psalms", chapter_start: 107, verse_start: 23, relation: "paraphrase" });
    await openPage(page, `/song-editor/songs/${song!.id}`);
    const search = await hydrated(page.getByPlaceholder("Search texts…"));
    await search.fill("psalm 107");
    await expect(page.getByRole("button", { name: new RegExp(text.title) })).toContainText("after Psalm 107:23");
  } finally {
    await admin.from("songs").delete().eq("id", song!.id);
    await admin.from("texts").delete().eq("id", text.id);
  }
});

test("a song editor picks a passage in English numbering and it's saved in Hebrew numbering, showing both", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Elijah Check ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    const reference = await hydrated(page.getByLabel("Scripture reference"));
    await reference.fill("mal");
    await page.getByRole("button", { name: "Malachi", exact: true }).click();
    await expect(reference).toHaveValue("Malachi ");
    await reference.pressSequentially("4:5");
    await page.getByRole("button", { name: "English Bible" }).click();
    await expect(page.getByText("Saved as Malachi 3:23 (English 4:5)")).toBeVisible();
    // In Hebrew numbering Malachi has no chapter 4.
    await page.getByRole("button", { name: "Hebrew" }).click();
    await expect(page.getByText("Malachi has 3 chapters.")).toBeVisible();
    await page.getByRole("button", { name: "English Bible" }).click();
    await page.getByRole("button", { name: "Add source" }).click();
    await expect(page.getByRole("button", { name: "Remove Malachi 3:23 (English 4:5)" })).toBeVisible();

    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect.poll(async () => (await admin.from("song_sources").select("book, chapter_start, verse_start").eq("song_id", song.id)).data)
      .toEqual([{ book: "Malachi", chapter_start: 3, verse_start: 23 }]);
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("an editor dates a song to a century and the song page shows it that way", async ({ page }) => {
  const { data: song, error } = await admin.from("songs").insert({ title: `Century Check ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error || !song) throw error;
  try {
    await openPage(page, `/song-editor/songs/${song.id}`);
    await (await hydrated(page.getByLabel("Year written"))).fill("1850");
    await page.getByLabel("How exact").selectOption("century");
    await expect(page.getByText("Shows as 19th c.")).toBeVisible();

    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect.poll(async () => {
      const { data } = await admin.from("songs").select("year_written, year_written_precision").eq("id", song.id).single();
      return data;
    }).toEqual({ year_written: 1850, year_written_precision: "century" });

    await openPage(page, `/songs/${song.id}`);
    await expect(page.getByText("Written: 19th c.")).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a song editor opens a text's editor from the text's page", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  const { data: text } = await admin.from("texts").insert({ title: `Harbour Canticle ${s}`, slug: "x", kind: "liturgy" }).select("id, slug").single();
  try {
    await openPage(page, `/texts/${text!.slug}`);
    await page.getByRole("link", { name: "Edit", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/song-editor/texts/${text!.slug}$`));
  } finally {
    await admin.from("texts").delete().eq("id", text!.id);
  }
});
