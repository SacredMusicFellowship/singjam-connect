import type { MetadataRoute } from "next";
import { BLOG_ORIGIN, fetchAllRows, jamPath, loadBrowsePaths } from "@singjam/core";
import { CATALOGUE_LISTS_TAG, supabaseCatalogueAdmin } from "@/lib/supabase/catalogue";
import { loadBlogPosts } from "@/lib/blog";
import { SITE_URL } from "@/lib/stripe";

// Daily as well as when the catalogue changes: it lists upcoming jams, which the catalogue log doesn't cover.
export const revalidate = 86400;

const PAGES = ["/", "/search", "/jams", "/browse", "/people", "/artists", "/texts", "/tunes", "/scripture", "/about", "/assistants", "/terms", "/privacy"];

// Blog posts live on inside.singjam.org. They can be listed here because that
// host serves the same robots.txt, which names this sitemap.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // service_role, not the anon-facing client: this route only enumerates
  // already-public URLs (the jams query below still filters to public/official
  // itself), and it needs to run without the 8s statement_timeout ENG-280 put
  // on the authenticator role, which this full-catalogue build-time query can
  // cross under the concurrent load of ENG-282's prebuilt song pages.
  const db = supabaseCatalogueAdmin(CATALOGUE_LISTS_TAG);
  const [songs, browse, jams] = await Promise.all([
    fetchAllRows<{ slug: string; updated_at: string | null }>((f, t) =>
      db.from("songs").select("slug, updated_at").not("slug", "is", null).order("id").range(f, t)),
    loadBrowsePaths(db),
    fetchAllRows<{ id: string; short_code: string | null }>((f, t) =>
      db.from("jams").select("id, short_code").in("visibility", ["public", "official"])
        .gte("starts_at", new Date().toISOString()).order("id").range(f, t)),
  ]);
  const url = (path: string) => `${SITE_URL}${path}`;
  return [
    ...PAGES.map((p) => ({ url: url(p) })),
    ...songs.map((s) => ({ url: url(`/songs/${s.slug}`), lastModified: s.updated_at ?? undefined })),
    ...browse.map((p) => ({ url: url(p) })),
    ...jams.map((j) => ({ url: url(jamPath(j)) })),
    { url: `${BLOG_ORIGIN}/` },
    ...loadBlogPosts().map((p) => ({ url: `${BLOG_ORIGIN}/${p.slug}`, lastModified: p.published_at })),
  ];
}
