import { createClient } from "@supabase/supabase-js";

// RLS-scoped client authenticated by a bearer access token instead of cookies.
// Used by API routes that the native app calls with `Authorization: Bearer <token>`.
export function supabaseFromBearer(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
}

// The bearer token a route may sign the caller in with: the native app's session.
// Tokens Supabase issues to an OAuth client (ChatGPT, Claude) carry a `client_id`
// claim and are refused here, so a connector reaches only the tools its own server
// offers. The token is still verified by `auth.getUser` before anyone is trusted.
export function appBearer(req: Request): string | null {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  return isOAuthClientToken(token) ? null : token;
}

export function isOAuthClientToken(token: string): boolean {
  const payload = token.split(".")[1];
  if (!payload) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return claims != null && typeof claims === "object" && "client_id" in claims;
  } catch {
    return false;
  }
}

// The bearer token for the connector's /mcp server: only tokens Supabase issued to an
// OAuth client. The app's own session tokens are refused there, as connector tokens
// are refused everywhere else.
export function connectorBearer(req: Request): string | null {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  return isOAuthClientToken(token) ? token : null;
}
