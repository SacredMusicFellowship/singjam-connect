import { randomUUID } from "node:crypto";
import { authFile, expect, refs, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

async function makeSong() {
  const title = `Song Report ${randomUUID().slice(0, 8)}`;
  const { data: song, error } = await admin.from("songs").insert({ title }).select("id, slug").single();
  if (error || !song) throw error;
  return { ...song, title };
}

test("a signed-out visitor is sent to sign in to report a problem", async ({ browser }) => {
  const song = await makeSong();
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const page = await context.newPage();
    await openPage(page, `/songs/${song.slug}`);
    const links = page.getByRole("link", { name: "Report a problem with this song" });
    await expect(links).toHaveCount(2);
    await (await hydrated(links.last())).click();
    await expect(page).toHaveURL(new RegExp(`/auth\\?next=${encodeURIComponent(`/songs/${song.slug}`)}`));
  } finally {
    await context.close();
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("a member reports a wrong songwriter and tags in one go; a song editor settles it and the member hears back", async ({ page, freshMember, browser }) => {
  const song = await makeSong();
  try {
    await openPage(page, `/songs/${song.slug}`);
    await (await hydrated(page.getByRole("button", { name: "Report a problem with this song" }).last())).click();
    // No chart on this song, so there's nothing to report about one.
    await expect(page.getByText("The chord chart", { exact: true })).toBeHidden();
    await page.getByText("Songwriters", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Report", exact: true })).toBeDisabled();
    await expect(page.getByPlaceholder("Who wrote it?")).toBeVisible();
    await page.getByText("Tags", { exact: true }).click();
    await page.getByPlaceholder("What's wrong, and what should it say?").fill("Words by John Newton");
    await page.getByPlaceholder("Where you found it (optional link)").fill("https://hymnary.org/text/amazing_grace");
    await page.getByRole("button", { name: "Report", exact: true }).click();
    await expect(page.getByText("Thanks — a song editor will take a look.")).toBeVisible();

    const reports = async () => (await admin.from("song_reports").select("areas, note, source_url, status, reply").eq("song_id", song.id)).data;
    expect(await reports()).toEqual([
      { areas: ["songwriters", "tags"], note: "Words by John Newton", source_url: "https://hymnary.org/text/amazing_grace", status: "open", reply: null },
    ]);
    // A report that repeats an open area is turned away.
    const again = await page.request.post(`/api/songs/${song.id}/report`, { data: { areas: ["title", "tags"], note: "Again" } });
    expect(again.status()).toBe(409);
    await expect.poll(async () =>
      (await admin.from("notifications").select("title").eq("user_id", refs.members.editor.profile.id).eq("type", "song_report")).data?.map((n) => n.title),
    ).toContain(`Someone reported a problem with “${song.title}”`);

    const editorContext = await browser.newContext({ storageState: authFile("editor") });
    try {
      const editor = await editorContext.newPage();
      // Older notifications link to the queue's old address.
      await openPage(editor, "/song-editor/charts");
      await expect(editor).toHaveURL(/\/song-editor\/review$/);
      await expect(editor.getByRole("heading", { name: /Songs to review/ })).toBeVisible();
      const row = editor.getByRole("listitem").filter({ has: editor.getByRole("link", { name: song.title }) });
      await expect(row.getByText(/Songwriters · Tags · reported by/)).toBeVisible();
      await expect(row.getByText("Words by John Newton")).toBeVisible();
      await row.getByPlaceholder("Reply to the reporters (optional)").fill("Thanks, credited him");
      await (await hydrated(row.getByRole("button", { name: "Fixed" }))).click();
      await expect(editor.getByRole("link", { name: song.title })).toBeHidden();
    } finally {
      await editorContext.close();
    }

    expect((await reports())?.[0]).toMatchObject({ status: "fixed", reply: "Thanks, credited him" });
    await expect.poll(async () =>
      (await admin.from("notifications").select("title, body").eq("user_id", freshMember.id).eq("type", "song_review")).data,
    ).toEqual([{ title: `We fixed “${song.title}”`, body: "Thanks, credited him" }]);
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});

test("one report can cover the chord chart and the title together, and the editor sees them in one entry", async ({ page, freshMember, browser }) => {
  const song = await makeSong();
  const chartUrl = `https://tabs.ultimate-guitar.com/tab/test/song-report-chords-${randomUUID().slice(0, 8)}`;
  await admin.from("songs").update({ chord_chart_url: chartUrl }).eq("id", song.id);
  try {
    await openPage(page, `/songs/${song.slug}`);
    await (await hydrated(page.getByRole("button", { name: "Report a problem with this song" }).first())).click();
    const choices = page.locator("form").getByRole("checkbox");
    await expect(choices.first()).toHaveAccessibleName("The chord chart");
    await page.getByText("The chord chart", { exact: true }).click();
    await page.getByText("Title", { exact: true }).click();
    await page.getByPlaceholder("What should the title be?").fill(`${song.title} (Live)`);
    // The chart needs its reason too.
    await expect(page.getByRole("button", { name: "Report", exact: true })).toBeDisabled();
    await page.getByText("Link doesn't work", { exact: true }).click();
    await page.getByRole("button", { name: "Report", exact: true }).click();
    await expect(page.getByText("Thanks — a song editor will take a look.")).toBeVisible();

    expect((await admin.from("song_reports").select("areas, note, reporter_id").eq("song_id", song.id)).data).toEqual([
      { areas: ["title"], note: `${song.title} (Live)`, reporter_id: freshMember.id },
    ]);
    const { data: chartReports } = await admin
      .from("chord_chart_comments")
      .select("reason, author_id, chord_chart_submissions!inner(song_id)")
      .eq("chord_chart_submissions.song_id", song.id)
      .eq("kind", "report");
    expect(chartReports?.map((c) => [c.reason, c.author_id])).toEqual([["broken_link", freshMember.id]]);

    const editorContext = await browser.newContext({ storageState: authFile("editor") });
    try {
      const editor = await editorContext.newPage();
      await openPage(editor, "/song-editor/review");
      const entries = editor.locator("main ul.divide-y > li").filter({ has: editor.getByRole("link", { name: song.title }) });
      await expect(entries).toHaveCount(1);
      await expect(entries.getByText(/^Title$/)).toBeVisible();
      await expect(entries.getByText(/^Link doesn't work$/)).toBeVisible();
      await expect(entries.getByRole("button", { name: "Fixed" })).toHaveCount(1);
      await expect(entries.getByRole("button", { name: "Keep" })).toBeVisible();
    } finally {
      await editorContext.close();
    }
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});
