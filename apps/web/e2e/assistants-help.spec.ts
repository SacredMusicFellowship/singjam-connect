import { expect, test } from "./fixtures";

test("the assistants help page explains how to connect, what to ask and what an app can't do, and links to the privacy section", async ({ page }) => {
  await page.goto("/assistants");
  await expect(page.getByRole("heading", { name: "Use SingJam with ChatGPT or Claude", level: 1 })).toBeVisible();
  await expect(page.getByText("https://singjam.org/mcp").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Try asking" })).toBeVisible();
  await expect(page.getByText("add new songs to SingJam")).toBeVisible();

  await page.getByRole("link", { name: "Privacy Policy" }).first().click();
  await expect(page).toHaveURL(/\/privacy#connected-apps$/);
  await expect(page.getByRole("heading", { name: "7. AI assistants you connect (ChatGPT, Claude)" })).toBeInViewport();
});
