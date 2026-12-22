import { expect, refs, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";

const text = scenario.texts[0];
const tune = scenario.tunes.find((t) => t.name)!;
const book = scenario.collections[0];

test("a visitor finds a text from the browse page, and every setting of it", async ({ page }) => {
  await openPage(page, "/browse");
  await page.getByRole("link", { name: /^See all \d+ texts?$/ }).click();
  await expect(page).toHaveURL(/\/texts$/);
  await page.getByRole("link", { name: new RegExp(`^${text.title} \\d+$`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: text.title })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(`${refs.hymnSettings.length} settings`);
});

test("a visitor finds a tune by name from the browse page", async ({ page }) => {
  await openPage(page, "/browse");
  await page.getByRole("link", { name: /^See all \d+ tunes?$/ }).click();
  await expect(page).toHaveURL(/\/tunes$/);
  await page.getByRole("link", { name: new RegExp(`^${tune.name} \\d+$`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: tune.name! })).toBeVisible();
});

test("a visitor finds a songbook from the browse page, and sees its songs in book order", async ({ page }) => {
  await openPage(page, "/browse");
  await page.getByRole("link", { name: /^See all \d+ songbooks?$/ }).click();
  await expect(page).toHaveURL(/\/books$/);
  await page.getByRole("link", { name: new RegExp(`^${book.name} \\d+$`) }).click();
  await expect(page).toHaveURL(/\/books\//);
  await expect(page.getByRole("heading", { level: 1, name: book.name })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(`${refs.hymnSettings.length} songs`);
  // Both settings share a title, so book order (#1 before #2) shows in which tune comes first.
  const mainText = await page.locator("main").innerText();
  expect(mainText.indexOf("Fernhollow")).toBeLessThan(mainText.indexOf("Carrow Green"));
  await expect(page.getByRole("button", { name: "Book order" })).toBeVisible();
  // Too few songs here to need a search box (BrowseSongList's SEARCH_THRESHOLD).
  await expect(page.getByRole("searchbox", { name: "Search these songs" })).toHaveCount(0);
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

// A recording artist linked to themselves as a songwriter (migration 299): each page links to the other.
test("a visitor goes from a recording artist's page to their songwriter page and back", async ({ page }) => {
  const singer = scenario.artists.find((a) => a.person_id)!;
  await openPage(page, "/artists/cass-underhill");
  await expect(page.getByRole("heading", { level: 1, name: singer.name })).toBeVisible();
  await page.getByRole("link", { name: "Songwriter", exact: true }).click();
  await expect(page).toHaveURL(/\/people\/cass-underhill$/);
  await expect(page.getByRole("heading", { level: 1, name: singer.name })).toBeVisible();
  await page.getByRole("link", { name: "Recording artist", exact: true }).click();
  await expect(page).toHaveURL(/\/artists\/cass-underhill$/);
});

// The seeded ilahi is in Maqam Hicaz.
test("a visitor finds an ilahi by its maqam from the browse page, and the maqam's other names", async ({ page }) => {
  const ilahi = scenario.songs.find((s) => s.score_url)!;
  await openPage(page, "/browse");
  await expect(page.getByRole("heading", { name: "Maqams" })).toBeVisible();
  await page.getByRole("link", { name: /^Hicaz \d+$/ }).click();
  await expect(page).toHaveURL(/\/modes\/hicaz$/);
  await expect(page.locator("p", { hasText: "Also known as:" })).toContainText(/Hijaz.*Hicâz/);
  await expect(page.getByText(ilahi.title).first()).toBeVisible();
});
