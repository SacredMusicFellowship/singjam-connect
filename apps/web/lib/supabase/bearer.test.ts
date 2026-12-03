import { describe, expect, it } from "vitest";
import { appBearer, connectorBearer, isOAuthClientToken } from "./bearer";

function jwt(claims: Record<string, unknown>) {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${part({ alg: "ES256", typ: "JWT" })}.${part(claims)}.signature`;
}

const session = jwt({ sub: "user-1", role: "authenticated", session_id: "s1" });
const connector = jwt({ sub: "user-1", role: "authenticated", session_id: "s2", client_id: "9a8b7c6d" });

function reqWith(authorization?: string) {
  return new Request("http://localhost/api/x", { headers: authorization ? { Authorization: authorization } : {} });
}

describe("appBearer", () => {
  it("returns the native app's session token", () => {
    expect(appBearer(reqWith(`Bearer ${session}`))).toBe(session);
  });

  it("refuses a token Supabase issued to an OAuth client such as ChatGPT or Claude", () => {
    expect(appBearer(reqWith(`Bearer ${connector}`))).toBeNull();
  });

  it("returns null without an Authorization header", () => {
    expect(appBearer(reqWith())).toBeNull();
  });

  it("passes a token it can't read on to auth.getUser, which rejects it", () => {
    expect(appBearer(reqWith("Bearer not-a-jwt"))).toBe("not-a-jwt");
  });
});

describe("isOAuthClientToken", () => {
  it("is true only when the token carries client_id", () => {
    expect(isOAuthClientToken(connector)).toBe(true);
    expect(isOAuthClientToken(session)).toBe(false);
    expect(isOAuthClientToken("a.%%%.c")).toBe(false);
  });
});

describe("connectorBearer", () => {
  it("accepts only tokens issued to an OAuth client, for the /mcp server", () => {
    expect(connectorBearer(reqWith(`Bearer ${connector}`))).toBe(connector);
    expect(connectorBearer(reqWith(`Bearer ${session}`))).toBeNull();
    expect(connectorBearer(reqWith())).toBeNull();
  });
});
