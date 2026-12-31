import { expect, refs, test } from "./fixtures";
import { admin } from "./support/supabase";

// Public pages are built once and then served from the cache (ENG-284). A page that goes back to
// being built for every visit still looks right, so only this catches it. next dev builds every
// request, so it needs the production build CI runs.
const cached = !!process.env.CI || process.env.E2E_PROD === "1";

const PER_VISIT = /^\/jam\//;

test("public pages come from the cache on a second visit", async ({ request, baseURL }, testInfo) => {
  test.skip(!cached, "next dev doesn't cache pages");
  test.skip(testInfo.project.name !== "desktop-chrome", "the server's answer is the same in every browser");

  // One page of each kind in the sitemap, so a new kind of page is covered as soon as it's listed.
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    .filter((url) => url.startsWith(baseURL!)).map((url) => url.slice(baseURL!.length) || "/").filter((path) => !PER_VISIT.test(path));
  const kind = (path: string) => { const [, first, ...rest] = path.split("/"); return `${first}/${rest.length}`; };
  const sample = [...new Map(listed.map((path) => [kind(path), path])).values()];
  expect(sample.length).toBeGreaterThan(20);

  const { data: genre } = await admin.from("tags").select("slug").eq("type", "genre").eq("name", "Folk").single();
  // Filters and page numbers live in the address, and the same cached page answers them all.
  const browse = `/genres/${genre!.slug}`;
  const paths = [...sample, browse, `${browse}?page=2`, `${browse}?page=2&vibe=Ballad`, `${browse}/traditional`, `/songs/${refs.songs[0].id}`];

  await Promise.all(paths.map(async (path) => {
    // Another test's catalogue change can refresh a page between two visits, so allow it a few.
    await expect.poll(async () => {
      const response = await request.get(path);
      return `${response.status()} ${response.headers()["x-nextjs-cache"] ?? "built for this visit"}`;
    }, { message: `${path} should come from the cache`, timeout: 15_000 }).toBe("200 HIT");
  }));
});
