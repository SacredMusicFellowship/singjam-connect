import { expect, refs, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";

const text = scenario.texts[0];
const tune = scenario.tunes.find((t) => t.name)!;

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

// The seeded hymn paraphrases Psalm 139. The scripture pages stay cached until the catalogue refreshes, so a source
// added during the test wouldn't show on them yet.
test("a visitor opens a chapter of scripture and sees the song that sets it", async ({ page }) => {
  await openPage(page, "/scripture");
  await expect(page.getByRole("heading", { name: "Hebrew Bible" })).toBeVisible();
  await page.getByRole("link", { name: "Psalms, chapter 139" }).click();
  await expect(page).toHaveURL(/\/scripture\/psalms\/139$/);
  await expect(page.getByText(refs.hymnSettings[0].title).first()).toBeVisible();
});

test("a chapter that doesn't exist shows the not-found page, and Malachi 4 opens the chapter that holds it", async ({ page }) => {
  await page.goto("/scripture/psalms/151");
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
  await page.goto("/scripture/malachi/4");
  await expect(page).toHaveURL(/\/scripture\/malachi\/3$/);
  await expect(page.getByRole("heading", { level: 1, name: "Malachi 3 (English 3–4)" })).toBeVisible();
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
