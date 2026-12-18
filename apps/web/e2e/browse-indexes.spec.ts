import { expect, refs, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";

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

// The seeded hymn paraphrases Psalm 139. The scripture pages are cached for an hour, so a source
// added during the test wouldn't show on them yet.
test("a visitor opens a chapter of scripture and sees the song that sets it", async ({ page }) => {
  await openPage(page, "/scripture");
  await expect(page.getByRole("heading", { name: "Hebrew Bible" })).toBeVisible();
  await page.getByRole("link", { name: "Psalms, chapter 139" }).click();
  await expect(page).toHaveURL(/\/scripture\/psalms\/139$/);
  await expect(page.getByText(refs.hymnSettings[0].title).first()).toBeVisible();
});
