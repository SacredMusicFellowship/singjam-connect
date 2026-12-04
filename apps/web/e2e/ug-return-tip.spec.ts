import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

const TIP = "Opening another chart?";

// Playwright keeps every page visible, so switching to the UG app and back is
// played out as the browser reports it.
async function leaveAndComeBack(page: Page) {
  await page.evaluate(() => {
    const set = (value: string) => Object.defineProperty(document, "visibilityState", { value, configurable: true });
    set("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    set("visible");
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

async function openChart(page: Page) {
  const popup = page.waitForEvent("popup");
  await page.getByTitle("Chord chart").filter({ visible: true }).first().click();
  await (await popup).close();
}

test.describe("Ultimate Guitar return tip", () => {
  let song: { id: string; slug: string };

  test.beforeEach(async () => {
    const { data, error } = await admin
      .from("songs")
      .insert({ title: `UG Tip ${randomUUID().slice(0, 8)}`, chord_chart_url: "https://tabs.ultimate-guitar.com/tab/test/ug-tip-chords-1" })
      .select("id, slug")
      .single();
    if (error || !data) throw error;
    song = data;
  });

  test.afterEach(async () => {
    await admin.from("songs").delete().eq("id", song.id);
  });

  test("on a phone, the tip shows after coming back from a UG chart; close hides it once, and it can be turned off for good", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "desktop-chrome", "Phones and tablets only");
    await openPage(page, `/songs/${song.slug}`);
    await expect(page.getByText(TIP)).toHaveCount(0);

    await openChart(page);
    await expect(page.getByText(TIP)).toHaveCount(0);

    await leaveAndComeBack(page);
    await expect(page.getByText(TIP)).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByText(TIP)).toHaveCount(0);

    await openChart(page);
    await leaveAndComeBack(page);
    await expect(page.getByText(TIP)).toBeVisible();
    await page.getByRole("button", { name: "Don't show this again" }).click();
    await expect(page.getByText(TIP)).toHaveCount(0);

    await openChart(page);
    await leaveAndComeBack(page);
    await expect(page.getByText(TIP)).toHaveCount(0);
    await page.reload();
    await expect(page.getByTitle("Chord chart").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(TIP)).toHaveCount(0);
  });

  test("on a computer, there's no tip", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chrome", "Computers only");
    await openPage(page, `/songs/${song.slug}`);
    await openChart(page);
    await leaveAndComeBack(page);
    await expect(page.getByTitle("Chord chart").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(TIP)).toHaveCount(0);
  });
});
