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

  it.each(["/auth", "/authors", "/privacy", "/search"])("lets the CDN store %s", async (path) => {
    expect(await cacheControlFor(path)).toBeNull();
  });
});
