import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import path from "path";

// netlify.toml answers security-scanner probes with a static 404 before any
// function runs (ENG-284). A rule that is too broad would break real pages, so
// this checks the rules against the paths that must keep working.
const toml = readFileSync(path.join(__dirname, "../../netlify.toml"), "utf8");
const rules = [...toml.matchAll(/\[\[redirects\]\]([\s\S]*?)(?=\n\[|$)/g)].map((m) => ({
  from: m[1].match(/from\s*=\s*"([^"]+)"/)?.[1] ?? "",
  to: m[1].match(/to\s*=\s*"([^"]+)"/)?.[1] ?? "",
  status: Number(m[1].match(/status\s*=\s*(\d+)/)?.[1]),
}));
const blocks = rules.filter((r) => r.status === 404);

// Netlify matches a rule exactly, or by prefix when it ends in /*.
const blocked = (p: string) =>
  blocks.some((r) => (r.from.endsWith("/*") ? p === r.from.slice(0, -2) || p.startsWith(r.from.slice(0, -1)) : p === r.from));

describe("netlify.toml scanner 404 rules", () => {
  it("only uses exact paths or a trailing /*", () => {
    expect(blocks.length).toBeGreaterThan(0);
    for (const r of blocks) expect(r.from).toMatch(/^\/[^*:]*(\/\*)?$/);
  });

  it("answers with a static file that exists", () => {
    for (const r of blocks) expect(existsSync(path.join(__dirname, "public", r.to))).toBe(true);
  });

  it.each(["/.env", "/.env.local", "/.git/config", "/.git/HEAD", "/config.json", "/api/env", "/.vite/manifest.json", "/wp-login.php", "/.aws/credentials"])(
    "blocks %s",
    (p) => expect(blocked(p)).toBe(true),
  );

  it.each([
    "/",
    "/.well-known/oauth-protected-resource",
    "/.well-known/oauth-protected-resource/mcp",
    "/.well-known/openai-apps-challenge",
    "/.well-known/oauth-authorization-server",
    "/.well-known/traffic-advice",
    "/.well-known/apple-app-site-association",
    "/.well-known/assetlinks.json",
    "/auth",
    "/auth/callback",
    "/api/songs",
    "/api/account",
    "/mcp",
    "/songs/amazing-grace",
    "/blog",
    "/robots.txt",
    "/sitemap.xml",
    "/favicon.ico",
    "/apple-touch-icon.png",
    "/icon",
    "/manifest.webmanifest",
    "/_next/static/chunks/main.js",
    "/fonts/inter.woff2",
  ])("keeps %s working", (p) => expect(blocked(p)).toBe(false));
});
