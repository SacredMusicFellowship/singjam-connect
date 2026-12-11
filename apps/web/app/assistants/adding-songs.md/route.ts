import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-static";

// The guide Ben points his own chatbots at when they add songs through
// Supabase. One copy lives in docs/; this serves it as read at build. Not
// linked from the site or the sitemap, and kept out of search results.
const GUIDE_PATH = path.join(process.cwd(), "../../docs/adding-songs-via-supabase.md");

export function GET() {
  return new Response(fs.readFileSync(GUIDE_PATH, "utf8"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" },
  });
}
