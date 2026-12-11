import { randomUUID } from "node:crypto";
import { authFile, expect, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

test.use({ storageState: authFile("admin") });

test("an admin edits an assistant guide, previews it, saves a version and loads an older one back", async ({ page }) => {
  const slug = `e2e-guide-${randomUUID().slice(0, 8)}`;
  const { error } = await admin.from("assistant_guides").insert({ slug, body: "# E2E guide\n\nRule one." });
  if (error) throw error;
  try {
    await openPage(page, `/admin/assistant-guides/${slug}`);
    await expect(page.getByRole("heading", { name: "E2E guide" })).toBeVisible();

    const rules = await hydrated(page.getByLabel("Guide rules"));
    await rules.fill("# E2E guide\n\nRule two.");
    await page.getByLabel("What changed").fill("Rule two replaces rule one.");

    await page.getByRole("button", { name: "Preview" }).click();
    const preview = page.getByLabel("Preview");
    await expect(preview).toContainText("**Version 2 · ");
    await expect(preview).toContainText("## Reference");
    await expect(preview).toContainText("Rule two replaces rule one.");
    await page.getByRole("button", { name: "Back to editing" }).click();

    await page.getByRole("button", { name: "Save as version 2" }).click();
    await expect(page.getByText("Saved as version 2.")).toBeVisible();
    await expect(page.getByText(/Version 2 · .*Current/)).toBeVisible();

    const { data } = await admin.rpc("assistant_guide", { p_slug: slug });
    expect(data).toContain("Rule two.");

    await page.getByRole("button", { name: "Load into editor" }).click();
    await expect(page.getByLabel("Guide rules")).toHaveValue("# E2E guide\n\nRule one.");
    await expect(page.getByLabel("What changed")).toHaveValue("Back to version 1.");
  } finally {
    await admin.from("assistant_guides").delete().eq("slug", slug);
  }
});
