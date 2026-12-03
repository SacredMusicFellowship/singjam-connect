import { createHash, randomBytes } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { localSupabaseKeys } from "@singjam/test-fixtures/local-supabase";

const keys = localSupabaseKeys();
export const CONNECT_CALLBACK = "http://localhost:3100/connect-test-callback";

// An app such as ChatGPT or Claude registers itself with Supabase and starts the sign-in, as a connector does.
export async function startConnecting(appName: string) {
  const registered = await fetch(`${keys.url}/auth/v1/oauth/clients/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: keys.anonKey },
    body: JSON.stringify({ client_name: appName, redirect_uris: [CONNECT_CALLBACK], token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] }),
  });
  expect(registered.ok, await registered.clone().text()).toBe(true);
  const { client_id: clientId } = await registered.json();
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const params = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: CONNECT_CALLBACK, state: "s1", code_challenge: challenge, code_challenge_method: "S256" });
  return { clientId: clientId as string, verifier, authorizeUrl: `${keys.url}/auth/v1/oauth/authorize?${params}` };
}

// The signed-in member allows the app on the consent page; returns the app's access token.
export async function connectApp(page: Page, appName: string) {
  await page.route(`${CONNECT_CALLBACK}**`, (route) => route.fulfill({ body: "connected" }));
  const { clientId, verifier, authorizeUrl } = await startConnecting(appName);
  await page.goto(authorizeUrl);
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  await page.waitForURL(/connect-test-callback\?/);
  const code = new URL(page.url()).searchParams.get("code")!;
  const tokenResponse = await fetch(`${keys.url}/auth/v1/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", apikey: keys.anonKey },
    body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: clientId, redirect_uri: CONNECT_CALLBACK, code_verifier: verifier }),
  });
  expect(tokenResponse.ok, await tokenResponse.clone().text()).toBe(true);
  const { access_token: token } = await tokenResponse.json();
  return { clientId, token: token as string };
}

export function claimsOf(token: string) {
  return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
}
