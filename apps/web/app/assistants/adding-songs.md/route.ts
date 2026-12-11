import { supabaseAdmin } from "@/lib/supabase/admin";

// The guide Ben points his own chatbots at when they add songs through
// Supabase. Its one copy is the assistant_guides row (migration 284), which
// they read word for word with select public.assistant_guide('adding-songs').
// Not linked from the site or the sitemap, and kept out of search results.
// Read on each request (only Ben's chatbots visit), so an edit shows at once.
export const dynamic = "force-dynamic";

const headers = { "Content-Type": "text/markdown; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" };

export async function GET() {
  const { data, error } = await supabaseAdmin().rpc("assistant_guide", { p_slug: "adding-songs" });
  if (error) return new Response("The guide couldn't be loaded.", { status: 500, headers });
  if (!data) return new Response("Not found.", { status: 404, headers });
  return new Response(data as string, { headers });
}
