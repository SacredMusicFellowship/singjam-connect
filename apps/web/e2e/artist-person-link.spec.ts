import { randomUUID } from "node:crypto";
import { authFile, expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

test.use({ storageState: authFile("editor") });

// Different names, so migration 301 doesn't link them on its own.
test("a song editor links a recording artist to their songwriter, then clears the link", async ({ page }) => {
  const s = randomUUID().slice(0, 8);
  const { data: artist } = await admin.from("artists").insert({ name: `Tamsin Reed Band ${s}` }).select("id, slug").single();
  const { data: person } = await admin.from("people").insert({ name: `Tamsin Reed ${s}` }).select("id, slug").single();
  try {
    await openPage(page, `/artists/${artist!.slug}`);
    await page.getByRole("link", { name: "Edit", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/song-editor/artists/${artist!.slug}$`));
    await expect(page.getByText("Not linked to a songwriter")).toBeVisible();

    await (await hydrated(page.getByPlaceholder("Search songwriters…"))).fill(`Tamsin Reed ${s}`);
    await page.getByRole("button", { name: `Tamsin Reed ${s}`, exact: true }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    // "Linked" shows once the save has also cleared the cached pages. ("Linked to" would
    // already match "Not linked to a songwriter": text matching ignores case.)
    await expect(page.getByText("Linked", { exact: true })).toBeVisible();
    await expect.poll(async () => (await admin.from("artists").select("person_id").eq("id", artist!.id).single()).data!.person_id).toBe(person!.id);

    await openPage(page, `/artists/${artist!.slug}`);
    await expect(page.getByRole("link", { name: "Songwriter", exact: true })).toHaveAttribute("href", `/people/${person!.slug}`);

    await openPage(page, `/song-editor/artists/${artist!.slug}`);
    await (await hydrated(page.getByRole("button", { name: "Clear link" }))).click();
    await expect(page.getByText("Link cleared", { exact: true })).toBeVisible();
    await expect.poll(async () => (await admin.from("artists").select("person_id").eq("id", artist!.id).single()).data!.person_id).toBeNull();
    await openPage(page, `/song-editor/artists/${artist!.slug}`);
    await expect(page.getByText("Not linked to a songwriter")).toBeVisible();
  } finally {
    await admin.from("artists").delete().eq("id", artist!.id);
    await admin.from("people").delete().eq("id", person!.id);
  }
});
