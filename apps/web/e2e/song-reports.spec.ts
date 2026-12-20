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

test("a member reports a wrong songwriter; a song editor settles it and the member hears back", async ({ page, freshMember, browser }) => {
  const song = await makeSong();
  try {
    await openPage(page, `/songs/${song.slug}`);
    await (await hydrated(page.getByRole("button", { name: "Report a problem with this song" }).last())).click();
    // No chart on this song, so there's nothing to report about one.
    await expect(page.getByText("The chord chart", { exact: true })).toBeHidden();
    await page.getByText("Songwriters", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Report", exact: true })).toBeDisabled();
    await page.getByPlaceholder("Who wrote it?").fill("Words by John Newton");
    await page.getByPlaceholder("Where you found it (optional link)").fill("https://hymnary.org/text/amazing_grace");
    await page.getByRole("button", { name: "Report", exact: true }).click();
    await expect(page.getByText("Thanks — a song editor will take a look.")).toBeVisible();

    const reports = async () => (await admin.from("song_reports").select("area, note, source_url, status, reply").eq("song_id", song.id)).data;
    expect(await reports()).toEqual([
      { area: "songwriters", note: "Words by John Newton", source_url: "https://hymnary.org/text/amazing_grace", status: "open", reply: null },
    ]);
    // The same report again is turned away while the first is open.
    const again = await page.request.post(`/api/songs/${song.id}/report`, { data: { area: "songwriters", note: "Again" } });
    expect(again.status()).toBe(409);
    await expect.poll(async () =>
      (await admin.from("notifications").select("title").eq("user_id", refs.members.editor.profile.id).eq("type", "song_report")).data?.map((n) => n.title),
    ).toContain(`Someone reported a problem with “${song.title}”`);

    const editorContext = await browser.newContext({ storageState: authFile("editor") });
    try {
      const editor = await editorContext.newPage();
      await openPage(editor, "/song-editor/charts");
      await expect(editor.getByRole("heading", { name: /Songs to review/ })).toBeVisible();
      const row = editor.getByRole("listitem").filter({ has: editor.getByRole("link", { name: song.title }) });
      await expect(row.getByText(/Songwriters · reported by/)).toBeVisible();
      await expect(row.getByText("Words by John Newton")).toBeVisible();
      await row.getByPlaceholder("Reply to the reporter (optional)").fill("Thanks, credited him");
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
