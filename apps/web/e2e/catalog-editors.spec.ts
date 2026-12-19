import { randomUUID } from "node:crypto";
import { authFile, expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// A made-up Hebrew word per test, so a search in Hebrew finds only this test's text.
const hebrew = (s: string) => s.split("").map((c) => "אבגדהוזחטיכלמנסעפ"[parseInt(c, 16)]).join("");

test.describe("as a song editor", () => {
  test.use({ storageState: authFile("editor") });

  test("a text's title in its own script shows on its page, and a search in that script finds the song that sets it", async ({ page }) => {
    const s = randomUUID().slice(0, 8);
    const title = `${hebrew(s)} שלום`;
    const { data: text } = await admin.from("texts").insert({ title: `Harbour Blessing ${s}`, slug: "x", kind: "liturgy" }).select("id, slug").single();
    const { data: song } = await admin.from("songs").insert({ title: `Harbour Blessing ${s}`, text_id: text!.id }).select("id").single();
    try {
      await openPage(page, `/song-editor/texts/${text!.slug}`);
      await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
      await (await hydrated(page.getByLabel("New title", { exact: true }))).fill(title);
      await page.getByLabel("New title kind").selectOption("original");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("Saved")).toBeVisible();
      await expect.poll(async () => (await admin.from("text_titles").select("title, kind").eq("text_id", text!.id)).data).toEqual([{ title, kind: "original" }]);

      await page.getByRole("link", { name: "View", exact: true }).click();
      await expect(page).toHaveURL(`/texts/${text!.slug}`);
      await expect(page.getByRole("main").getByText(title, { exact: true })).toBeVisible();

      // Vowel points in the query don't matter.
      await openPage(page, `/search?q=${encodeURIComponent(`${hebrew(s)} שָׁלוֹם`)}`);
      await expect(page.getByRole("link", { name: `Harbour Blessing ${s}` }).first()).toBeVisible();
      await expect(page.getByText(`aka: ${title}`)).toBeVisible();
    } finally {
      await admin.from("songs").delete().eq("id", song!.id);
      await admin.from("texts").delete().eq("id", text!.id);
    }
  });

  test("a tune's finished review is picked up, applied to the form, and saved with the page's Save", async ({ page }) => {
    const s = randomUUID().slice(0, 8);
    const { data: tune } = await admin.from("tunes").insert({ name: `Gullbright ${s}`, slug: "x" }).select("id, slug").single();
    const composer = `Maren Holt ${s}`;
    try {
      const requestedAt = new Date().toISOString();
      await admin.from("catalog_enrichment_proposals").insert({
        kind: "tune", entity_id: tune!.id,
        proposal: {
          requested_at: requestedAt, finished_at: requestedAt,
          suggestions: [
            { field: "meter", value: "8.7.8.7 D", agreed: true, source: null },
            { field: "composers", value: [composer], agreed: false, source: { name: "Hymnary", url: "https://hymnary.org/tune/x" } },
            { field: "year", value: 1813, agreed: false, source: "unconfirmed" },
          ],
          checks: [{ name: "GPT", ok: true }, { name: "Claude", ok: true }, { name: "Hymnary", ok: true }],
        },
      });

      await openPage(page, `/song-editor/tunes/${tune!.slug}`);
      await expect(page.getByRole("heading", { name: "Suggested improvements" })).toBeVisible();
      await expect(page.getByRole("checkbox", { name: /^Meter/ })).toBeChecked();
      await expect(page.getByRole("checkbox", { name: /^Composers/ })).not.toBeChecked();
      await expect(page.getByRole("link", { name: "from Hymnary" })).toHaveAttribute("href", "https://hymnary.org/tune/x");
      await (await hydrated(page.getByRole("checkbox", { name: /^Composers/ }))).check();
      await page.getByRole("button", { name: "Apply 2 suggestions" }).click();

      await expect(page.getByLabel("Meter")).toHaveValue("8.7.8.7 D");
      await expect(page.getByText(`${composer} composer · not saved yet`)).toBeVisible();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("Saved")).toBeVisible();

      await expect.poll(async () => (await admin.from("tunes").select("meter, year").eq("id", tune!.id).single()).data).toEqual({ meter: "8.7.8.7 D", year: null });
      await expect.poll(async () => (await admin.from("tune_credits").select("role, people(name)").eq("tune_id", tune!.id)).data)
        .toEqual([{ role: "composer", people: { name: composer } }]);
      await expect.poll(async () => (await admin.from("catalog_enrichment_proposals").select("kind").eq("entity_id", tune!.id)).data).toEqual([]);
    } finally {
      await admin.from("catalog_enrichment_proposals").delete().eq("entity_id", tune!.id);
      await admin.from("tunes").delete().eq("id", tune!.id);
      await admin.from("people").delete().eq("name", composer);
    }
  });

  test("Suggest improvements on a prayer asks the sources and says when there's nothing to change", async ({ page }) => {
    const s = randomUUID().slice(0, 8);
    const { data: prayer } = await admin.from("prayers").insert({ name: `Dusk Litany ${s}`, slug: "x", tradition: "christian" }).select("id, slug").single();
    try {
      await openPage(page, `/song-editor/prayers/${prayer!.slug}`);
      await (await hydrated(page.getByRole("button", { name: "✦ Suggest improvements" }))).click();
      await expect(page.getByText("No changes to suggest")).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(/^Checked: GPT/)).toBeVisible();
    } finally {
      await admin.from("catalog_enrichment_proposals").delete().eq("entity_id", prayer!.id);
      await admin.from("prayers").delete().eq("id", prayer!.id);
    }
  });
});
