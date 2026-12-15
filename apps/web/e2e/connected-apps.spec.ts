import { expect, test } from "./fixtures";
import { connectApp, startConnecting } from "./support/connector";
import { openPage } from "./support/signIn";

const MCP_URL = "http://localhost:3100/mcp";

function askConnector(token: string) {
  return fetch(MCP_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "1" } } }),
  });
}

test("the consent page says what an app can and can't do, including that it never adds songs", async ({ page, freshMember }) => {
  void freshMember;
  const { authorizeUrl } = await startConnecting("Consent Reader");
  await page.goto(authorizeUrl);
  await expect(page.getByRole("heading", { name: "Consent Reader wants to use your SingJam account" })).toBeVisible();
  await expect(page.getByText("RSVP to free jams and answer your jam invites")).toBeVisible();
  await expect(page.getByRole("heading", { name: "It can't" })).toBeVisible();
  await expect(page.getByText("add new songs to SingJam")).toBeVisible();
});

test("a member sees a connected app on the Account page and disconnecting it cuts it off", async ({ page, freshMember }) => {
  void freshMember;
  const { token } = await connectApp(page, "Disconnect Me Assistant");
  expect((await askConnector(token)).status).toBe(200);

  await openPage(page, "/account#connected-apps");
  const section = page.locator("#connected-apps");
  await expect(section.getByText("Disconnect Me Assistant")).toBeVisible();
  await expect(section.getByText(/^Connected \w{3} \d/)).toBeVisible();

  await section.getByRole("button", { name: "Disconnect", exact: true }).click();
  await section.getByRole("button", { name: "Cancel" }).click();
  await expect(section.getByText("Disconnect Me Assistant")).toBeVisible();

  await section.getByRole("button", { name: "Disconnect", exact: true }).click();
  await section.getByRole("button", { name: "Disconnect Disconnect Me Assistant" }).click();
  await expect(section.getByText("No apps are connected.")).toBeVisible();

  expect((await askConnector(token)).status).toBe(401);
  await page.reload();
  await expect(page.locator("#connected-apps").getByText("No apps are connected.")).toBeVisible();
});

test("reconnecting an app that registers itself again replaces the old connection instead of adding a second row", async ({ page, freshMember }) => {
  void freshMember;
  const first = await connectApp(page, "Reconnecting Assistant");
  const second = await connectApp(page, "Reconnecting Assistant");
  expect(second.clientId).not.toBe(first.clientId);

  expect((await askConnector(first.token)).status).toBe(401);
  expect((await askConnector(second.token)).status).toBe(200);

  await openPage(page, "/account#connected-apps");
  const section = page.locator("#connected-apps");
  await expect(section.getByText("Reconnecting Assistant")).toHaveCount(1);
});

test("signing out of SingJam leaves a connected app working", async ({ page, freshMember }) => {
  void freshMember;
  const { token } = await connectApp(page, "Stays Connected Assistant");

  await openPage(page, "/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();

  expect((await askConnector(token)).status).toBe(200);
});
