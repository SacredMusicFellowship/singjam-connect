import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import { admin } from "./support/supabase";

test("the sitemap lists songs and browse pages, and robots.txt points to it", async ({ request }) => {
  const title = `Lantern Road ${randomUUID().slice(0, 8)}`;
  const { data: song } = await admin.from("songs").insert({ title, slug: "x" }).select("id, slug").single();
  try {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
    expect(robots).toContain("Disallow: /api/");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain(`/songs/${song!.slug}</loc>`);
    expect(sitemap).toContain("/browse</loc>");
    expect(sitemap).toMatch(/\/(genres|forms|people)\/[^<]+<\/loc>/);
    expect(sitemap).not.toContain("/auth");
  } finally {
    await admin.from("songs").delete().eq("id", song!.id);
  }
});

test("a song page names its clean address as canonical, whatever the query", async ({ page }) => {
  const title = `Lantern Road ${randomUUID().slice(0, 8)}`;
  const { data: song } = await admin.from("songs").insert({ title, slug: "x" }).select("id, slug").single();
  try {
    await page.goto(`/songs/${song!.slug}?utm_source=newsletter`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/songs/${song!.slug}$`));
  } finally {
    await admin.from("songs").delete().eq("id", song!.id);
  }
});

test("sign-in and personal pages ask search engines not to index them; public pages don't", async ({ request }) => {
  for (const path of ["/auth?next=/terms", "/repertoire", "/sets", "/set/abc123"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.headers()["x-robots-tag"], path).toBe("noindex");
  }
  for (const path of ["/terms", "/blog", "/browse"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["x-robots-tag"], path).toBeUndefined();
  }
});

test("a song page's details are in the served HTML, for crawlers that don't run JavaScript", async ({ request }) => {
  const res = await request.get("/songs/lanterns-over-the-harbor-iris-pemberley");
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toMatch(/<h1[^>]*>Lanterns Over the Harbor<\/h1>/);
  expect(html).toContain("Iris Pemberley");
  expect(html).toContain("We lit the lamps along the water");
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"MusicComposition".*?)<\/script>/)![1]);
  expect(ld).toMatchObject({ name: "Lanterns Over the Harbor", composer: [{ name: "Iris Pemberley" }] });
});
