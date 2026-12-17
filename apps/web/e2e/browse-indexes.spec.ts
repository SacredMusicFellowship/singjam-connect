import { randomUUID } from "node:crypto";
import { expect, refs, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

const text = scenario.texts[0];
const tune = scenario.tunes.find((t) => t.name)!;

test("a visitor finds a text from the browse page, and every song that sets it", async ({ page }) => {
  await openPage(page, "/browse");
  await page.getByRole("link", { name: /^See all \d+ texts?$/ }).click();
  await expect(page).toHaveURL(/\/texts$/);
  await page.getByRole("link", { name: new RegExp(`^${text.title} \\d+$`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: text.title })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(`${refs.hymnSettings.length} songs`);
});

test("a visitor finds a tune by name from the browse page", async ({ page }) => {
  await openPage(page, "/browse");
  await page.getByRole("link", { name: /^See all \d+ tunes?$/ }).click();
  await expect(page).toHaveURL(/\/tunes$/);
  await page.getByRole("link", { name: new RegExp(`^${tune.name} \\d+$`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: tune.name! })).toBeVisible();
});

test("a visitor opens a chapter of scripture and sees the song that sets it", async ({ page }, testInfo) => {
  // A book per browser: the page is cached, so each makes its own.
  const book = { "desktop-chrome": "Obadiah", "iphone-safari": "Haggai", "android-chrome": "Nahum" }[testInfo.project.name] ?? "Obadiah";
  const title = `Watchtower ${randomUUID().slice(0, 8)}`;
  const { data: song } = await admin.from("songs").insert({ title, slug: "x" }).select("id").single();
  try {
    await admin.from("song_sources").insert({ song_id: song!.id, corpus: "tanakh", book, chapter_start: 1, verse_start: 3, relation: "quoted" });
    await openPage(page, "/scripture");
    await expect(page.getByRole("heading", { name: "Hebrew Bible" })).toBeVisible();
    await page.getByRole("link", { name: `${book}, chapter 1` }).click();
    await expect(page).toHaveURL(new RegExp(`/scripture/${book.toLowerCase()}/1$`));
    await expect(page.getByText(title)).toBeVisible();
  } finally {
    await admin.from("songs").delete().eq("id", song!.id);
  }
});
