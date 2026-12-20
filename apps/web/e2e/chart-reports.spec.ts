import { randomUUID } from "node:crypto";
import { authFile, expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

const FIRST = "https://tabs.ultimate-guitar.com/tab/test/chart-report-chords-1";
const BETTER = "https://tabs.ultimate-guitar.com/tab/test/chart-report-chords-2";

test("a new chart skips review; a reported one stays up until a song editor uses the suggested chart", async ({ page, freshMember, browser }) => {
  const title = `Chart Report ${randomUUID().slice(0, 8)}`;
  const { data: song, error } = await admin.from("songs").insert({ title }).select("id, slug").single();
  if (error || !song) throw error;
  const submissions = async () =>
    (await admin.from("chord_chart_submissions").select("url, status").eq("song_id", song.id).order("url")).data;
  const liveChart = async () => (await admin.from("songs").select("chord_chart_url").eq("id", song.id).single()).data?.chord_chart_url;

  try {
    await openPage(page, `/songs/${song.slug}`);
    await (await hydrated(page.getByTitle("Add chord chart").filter({ visible: true }).first())).click();
    await page.getByPlaceholder("Paste an Ultimate Guitar link…").fill(FIRST);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTitle("Chord chart", { exact: true }).filter({ visible: true }).first()).toBeVisible();
    expect(await submissions()).toEqual([{ url: FIRST, status: "approved" }]);

    // Members can't replace a chart, even by asking the server directly.
    const replace = await page.request.post(`/api/songs/${song.id}/charts`, { data: { url: BETTER } });
    expect(replace.status()).toBe(409);

    await page.getByRole("button", { name: "Report a problem with this song" }).first().click();
    await expect(page.getByRole("button", { name: "Report", exact: true })).toBeDisabled();
    await page.getByText("The chord chart", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Report", exact: true })).toBeDisabled();
    await page.getByText("Wrong chords", { exact: true }).click();
    await page.getByPlaceholder("Details about the chart (optional)").fill("The bridge is missing");
    await page.getByPlaceholder("A better Ultimate Guitar link (optional)").fill(BETTER);
    await page.getByRole("button", { name: "Report", exact: true }).click();
    await expect(page.getByText("Thanks — a song editor will take a look.")).toBeVisible();
    expect(await liveChart()).toBe(FIRST);

    const editorContext = await browser.newContext({ storageState: authFile("editor") });
    try {
      const editor = await editorContext.newPage();
      await openPage(editor, "/song-editor/charts");
      const row = editor.locator("div.space-y-3").filter({ has: editor.getByRole("link", { name: title }) }).last();
      await expect(row.getByText("The bridge is missing")).toBeVisible();
      await expect(row.getByText(/Wrong chords · reported by/)).toBeVisible();
      await (await hydrated(row.getByRole("button", { name: "Use this chart" }))).click();
      await expect(editor.getByRole("link", { name: title })).toBeHidden();
    } finally {
      await editorContext.close();
    }

    expect(await liveChart()).toBe(BETTER);
    expect(await submissions()).toEqual([{ url: FIRST, status: "rejected" }, { url: BETTER, status: "approved" }]);
    await expect.poll(async () =>
      (await admin.from("notifications").select("title").eq("user_id", freshMember.id)).data?.map((n) => n.title),
    ).toContain(`“${title}” has a new chord chart`);
  } finally {
    await admin.from("songs").delete().eq("id", song.id);
  }
});
