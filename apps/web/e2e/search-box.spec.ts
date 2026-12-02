import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

const titleField = (page: Page) => page.getByPlaceholder("e.g. Proud Mary");
const artistField = (page: Page) => page.getByPlaceholder("e.g. Creedence Clearwater Revival");

// Opens /search with a query and then the add form, whose fields follow what the
// search box works out (WebKit on CI can lose the first click, so it clicks until it opens).
async function searchThenOpenAddForm(page: Page, q: string) {
  await openPage(page, `/search?q=${encodeURIComponent(q)}`);
  await expect(async () => {
    if (!(await titleField(page).isVisible())) await page.getByRole("button", { name: "Add a missing song" }).click();
    await expect(titleField(page)).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
}

test("\"Title - Artist\" that finds nothing fills both fields of the add form", async ({ page, freshMember }) => {
  const title = `Harbour Waltz ${freshMember.id.slice(0, 8)}`;
  await searchThenOpenAddForm(page, `${title} - Zephyrine Quillfeather`);
  await expect(titleField(page)).toHaveValue(title);
  await expect(artistField(page)).toHaveValue("Zephyrine Quillfeather");
});

test("a pasted YouTube link fills the add form with the video's song, artist and link", async ({ page, freshMember }) => {
  void freshMember;
  await searchThenOpenAddForm(page, "https://youtu.be/mockvid0042");
  await expect(titleField(page)).toHaveValue("Harbour Lights");
  await expect(artistField(page)).toHaveValue("Mara Quill");
  await expect(page.getByPlaceholder("A YouTube, Spotify, Hymnary or Dil Beyti link")).toHaveValue("https://www.youtube.com/watch?v=mockvid0042");
});

test("a misspelled search offers the closest title, and choosing it finds the song", async ({ page, freshMember }) => {
  const title = `Lanternfield Serenade ${freshMember.id.slice(0, 8)}`;
  const { data: song } = await admin.from("songs").insert({ title }).select("id").single();
  try {
    await openPage(page, `/search?q=${encodeURIComponent(title.replace("Lanternfield", "Lanternfeild"))}`);
    const suggestion = page.getByRole("button", { name: title });
    await expect(suggestion).toBeVisible({ timeout: 20_000 });
    await suggestion.click();
    await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("id", song!.id);
  }
});
