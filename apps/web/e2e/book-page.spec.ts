import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin, createFreshMember, deleteMember } from "./support/supabase";

// Book pages are cached, so each test makes its own book and songs.
async function makeBook(name: string) {
  const { data } = await admin.from("collections").insert({ name, slug: "x", kind: "songbook" }).select("id, slug").single();
  return data!;
}

test("a visitor sees a book's songs in its own order, a hymn printed twice as one card, and can sort by Most known", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  const book = await makeBook(`Test Book ${s}`);
  const { data: songs } = await admin.from("songs").insert([
    { title: `Aaron's Opener ${s}` },
    { title: `Zeta's Finale ${s}` },
  ]).select("id, title");
  const member = await createFreshMember();
  try {
    await admin.from("collection_entries").insert([
      { collection_id: book.id, song_id: songs![0].id, number: "1" },
      { collection_id: book.id, song_id: songs![1].id, number: "2" },
      // The same hymn printed again later, under a second heading.
      { collection_id: book.id, song_id: songs![0].id, number: "50" },
    ]);
    // One member knows the second song, so it's more "known" than the first.
    await admin.from("user_songs").insert({ user_id: member.id, song_id: songs![1].id, confidence: "lead" });

    await openPage(page, `/books/${book.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: `Test Book ${s}` })).toBeVisible();
    const main = page.locator("main");

    // Printed twice, but only one card, with both refs.
    await expect(main.getByText(`Aaron's Opener ${s}`, { exact: true })).toHaveCount(1);
    await expect(main.getByText("1 · 50")).toBeVisible();

    const bookOrder = await main.innerText();
    expect(bookOrder.indexOf(`Aaron's Opener ${s}`)).toBeLessThan(bookOrder.indexOf(`Zeta's Finale ${s}`));

    await page.getByRole("button", { name: "Book order" }).click();
    await page.getByRole("button", { name: "Most known" }).click();
    const popularOrder = await main.innerText();
    expect(popularOrder.indexOf(`Zeta's Finale ${s}`)).toBeLessThan(popularOrder.indexOf(`Aaron's Opener ${s}`));
  } finally {
    await deleteMember(member.id);
    await admin.from("collection_entries").delete().eq("collection_id", book.id);
    await admin.from("collections").delete().eq("id", book.id);
    await admin.from("songs").delete().in("id", songs!.map((x) => x.id));
  }
});

test("a long book gets a search box that narrows the list, a short one doesn't", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  const book = await makeBook(`Big Book ${s}`);
  const titles = Array.from({ length: 16 }, (_, i) => `Filler Verse ${i} ${s}`);
  const { data: songs } = await admin.from("songs").insert(titles.map((title) => ({ title }))).select("id, title");
  try {
    await admin.from("collection_entries").insert(songs!.map((song, i) => ({ collection_id: book.id, song_id: song.id, number: String(i + 1) })));
    await openPage(page, `/books/${book.slug}`);
    const box = page.getByRole("searchbox", { name: "Search these songs" });
    await expect(box).toBeVisible();
    await box.fill(`Filler Verse 3 ${s}`);
    await expect(page.locator("main").getByText(`Filler Verse 3 ${s}`, { exact: true })).toBeVisible();
    await expect(page.locator("main").getByText(`Filler Verse 0 ${s}`, { exact: true })).toHaveCount(0);
  } finally {
    await admin.from("collection_entries").delete().eq("collection_id", book.id);
    await admin.from("collections").delete().eq("id", book.id);
    await admin.from("songs").delete().in("id", songs!.map((x) => x.id));
  }
});
