import { describe, it, expect } from "vitest";
import { readdirSync } from "fs";
import path from "path";
import type { Config } from "@netlify/functions";
import catalogueRateLimit, { config } from "./netlify/edge-functions/catalogue-rate-limit";

// Netlify ignores a rule it can't read without failing the deploy, so check it against Netlify's
// own type. Here rather than in the function, whose bundling is only ever tried by a deploy.
const rateLimit = { ...config.rateLimit, aggregateBy: config.rateLimit.aggregateBy as ("ip" | "domain")[] } satisfies Config["rateLimit"];

// Pages with an address per item that aren't part of the public catalogue. A new kind of page
// goes either here or in the rate limit's paths.
const NOT_CATALOGUE = ["admin", "blog", "jam", "profile", "set", "song-editor", "u"];

const appDir = path.join(__dirname, "app");
const hasItemPages = (dir: string): boolean =>
  readdirSync(dir, { withFileTypes: true }).some((e) => e.isDirectory() && (e.name.startsWith("[") || hasItemPages(path.join(dir, e.name))));
const itemRoutes = readdirSync(appDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && ![".well-known", "api", "auth", "mcp", "oauth"].includes(e.name) && hasItemPages(path.join(appDir, e.name)))
  .map((e) => e.name);

// Every path is "/<folder>/*", which matches anything below the folder.
const limited = (p: string) => config.path.some((rule) => p.startsWith(rule.slice(0, -1)));

describe("catalogue rate limit", () => {
  it("covers every kind of catalogue page", () => {
    expect(config.path).toEqual(itemRoutes.filter((r) => !NOT_CATALOGUE.includes(r)).sort().map((r) => `/${r}/*`));
  });

  it("only uses a trailing /*", () => {
    for (const p of config.path) expect(p).toMatch(/^\/[a-z-]+\/\*$/);
  });

  it.each(["/songs/amazing-grace", "/genres/folk", "/genres/folk/traditional", "/cultures/irish", "/themes/love", "/forms/hymn", "/scripture/psalms/23"])(
    "limits %s",
    (p) => expect(limited(p)).toBe(true),
  );

  // What people use during a singjam, and what sign-in, payments and connected apps need.
  it.each(["/", "/search", "/set/abc123", "/set/abc123/pdf", "/jam/abc123", "/jam/abc123/tickets", "/auth", "/auth/callback", "/api/songs/revalidate", "/api/stripe/webhook", "/mcp", "/_next/static/chunks/main.js", "/song-editor/songs/1"])(
    "never limits %s",
    (p) => expect(limited(p)).toBe(false),
  );

  it("allows an address 120 pages in 3 minutes, the longest window Netlify has", () => {
    expect(rateLimit).toEqual({ windowLimit: 120, windowSize: 180, aggregateBy: ["ip", "domain"] });
  });

  it("leaves every request it lets through alone, and never fails a page", () => {
    expect(catalogueRateLimit()).toBeUndefined();
    expect(config.onError).toBe("bypass");
  });
});
