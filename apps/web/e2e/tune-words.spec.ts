import { expect, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// Tune pages are cached, so the test makes its own tune.
test("a member adds other words sung to a tune from its page, credited to the tune's composer", async ({ page, freshMember }) => {
  const s = freshMember.id.slice(0, 8);
  const { data: tune } = await admin.from("tunes").insert({ name: `Gullhaven ${s}`, slug: "x" }).select("id, slug").single();
  const { data: composer } = await admin.from("people").insert({ name: `Orla Vance ${s}` }).select("id").single();
  await admin.from("tune_credits").insert({ tune_id: tune!.id, person_id: composer!.id, role: "composer" });
  try {
    await admin.from("songs").insert({ title: `Harbour Evensong ${s}`, tune_id: tune!.id });
    await openPage(page, `/tunes/${tune!.slug}`);
    await page.getByRole("button", { name: "Add other words" }).click();
    const add = page.getByRole("button", { name: "Add these words" });
    await expect(add).toBeDisabled();
    await page.getByLabel("Title of the words").fill(`Harbour Evensong ${s}`);
    await add.click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("already sung to this tune");

    await page.getByLabel("Title of the words").fill(`Morning Lantern ${s}`);
    await page.getByLabel("Who wrote the words?").fill(`Ada Fenn ${s}`);
    await add.click();

    await expect(page).toHaveURL(/\/songs\//);
    const { data } = await admin.from("songs").select("title, text_id, add_hints, song_composers(person_id)").eq("tune_id", tune!.id).eq("title", `Morning Lantern ${s}`).single();
    expect(data).toMatchObject({
      text_id: null,
      add_hints: { other_words: true, tune: `Gullhaven ${s}`, writers: `Ada Fenn ${s}` },
      song_composers: [{ person_id: composer!.id }],
    });
  } finally {
    await admin.from("songs").delete().eq("tune_id", tune!.id);
    await admin.from("tunes").delete().eq("id", tune!.id);
    await admin.from("people").delete().eq("id", composer!.id);
  }
});
