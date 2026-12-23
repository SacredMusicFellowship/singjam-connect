import { describe, expect, it } from "vitest";
import type { NextConfig } from "next";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
// @ts-expect-error next.config.js is plain JS with no type declarations
import config from "./next.config.js";

const nextConfig = config as NextConfig;

async function cacheControlFor(path: string) {
  const res = await unstable_getResponseFromNextConfig({ url: `https://singjam.org${path}`, nextConfig });
  return res.headers.get("cache-control");
}

describe("Cache-Control header rules", () => {
  it.each(["/auth/callback", "/auth/confirm", "/auth/reset-password", "/admin", "/admin/songs", "/oauth/consent"])(
    "keeps %s out of shared caches",
    async (path) => {
      expect(await cacheControlFor(path)).toBe("private, no-store");
    },
  );

  it.each(["/auth", "/auth?mode=signup", "/auth?next=%2Fjams", "/auth?invite=abc123", "/authors", "/privacy", "/search"])(
    "lets the CDN store %s",
    async (path) => {
      expect(await cacheControlFor(path)).toBeNull();
    },
  );

  it("keeps the home page's own short public cache", async () => {
    expect(await cacheControlFor("/")).toBe("public, max-age=60, s-maxage=60, stale-while-revalidate=3600");
  });
});
