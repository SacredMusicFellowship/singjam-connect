import { request as apiRequest } from "@playwright/test";
import { E2E_PASSWORD } from "@singjam/test-fixtures";
import { localSupabaseKeys } from "@singjam/test-fixtures/local-supabase";
import { expect, test } from "./fixtures";
import { CONNECT_CALLBACK, claimsOf, startConnecting } from "./support/connector";

const keys = localSupabaseKeys();

test("a member allows an assistant to use their account, and its token can't use the app's own routes", async ({ page, freshMember }) => {
  await page.route(`${CONNECT_CALLBACK}**`, (route) => route.fulfill({ body: "connected" }));
  const { clientId, verifier, authorizeUrl } = await startConnecting("Test Assistant");

  await page.goto(authorizeUrl);
  await expect(page).toHaveURL(/\/oauth\/consent\?authorization_id=/);
  await expect(page.getByRole("heading", { name: "Test Assistant wants to use your SingJam account" })).toBeVisible();
  await expect(page.getByText(`Signed in as ${freshMember.email}`)).toBeVisible();

  await page.getByRole("button", { name: "Allow", exact: true }).click();
  await page.waitForURL(/connect-test-callback\?/);
  const back = new URL(page.url());
  expect(back.searchParams.get("state")).toBe("s1");

  const tokenResponse = await fetch(`${keys.url}/auth/v1/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", apikey: keys.anonKey },
    body: new URLSearchParams({ grant_type: "authorization_code", code: back.searchParams.get("code")!, client_id: clientId, redirect_uri: CONNECT_CALLBACK, code_verifier: verifier }),
  });
  expect(tokenResponse.ok, await tokenResponse.clone().text()).toBe(true);
  const { access_token: connectorToken } = await tokenResponse.json();
  expect(claimsOf(connectorToken)).toMatchObject({ sub: freshMember.id, client_id: clientId });

  const signedIn = await fetch(`${keys.url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: keys.anonKey },
    body: JSON.stringify({ email: freshMember.email, password: E2E_PASSWORD }),
  });
  const { access_token: appToken } = await signedIn.json();

  const outside = await apiRequest.newContext({ baseURL: "http://localhost:3100" });
  const asApp = await outside.get("/api/songs/lookup", { headers: { Authorization: `Bearer ${appToken}` } });
  expect(asApp.status()).toBe(400);
  const asConnector = await outside.get("/api/songs/lookup", { headers: { Authorization: `Bearer ${connectorToken}` } });
  expect(asConnector.status()).toBe(401);
  await outside.dispose();
});

test("a member who doesn't allow it sends the assistant back with access denied", async ({ page, freshMember }) => {
  void freshMember;
  await page.route(`${CONNECT_CALLBACK}**`, (route) => route.fulfill({ body: "denied" }));
  const { authorizeUrl } = await startConnecting("Another Assistant");

  await page.goto(authorizeUrl);
  await expect(page.getByRole("heading", { name: "Another Assistant wants to use your SingJam account" })).toBeVisible();
  await page.getByRole("button", { name: "Don't allow" }).click();
  await page.waitForURL(/connect-test-callback\?/);
  expect(new URL(page.url()).searchParams.get("error")).toBe("access_denied");
});
