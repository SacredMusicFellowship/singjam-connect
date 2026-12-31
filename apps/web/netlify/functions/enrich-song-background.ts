import { createClient } from "@supabase/supabase-js";
import { enrichSong, runEnrichmentReview } from "../../lib/songEnrichment";
import { searchFirstLineIfInSet, searchFirstLineOnce } from "../../lib/firstLineSearch";
import { runCatalogReview } from "../../lib/catalogEnrichment";
import { requestRefreshFromServer } from "../../lib/requestCatalogueRefresh";

// A "-background" Netlify function: the caller gets 202 at once and the work has
// 15 minutes, well past the 60s limit for normal functions.
export const handler = async (event: { httpMethod: string; headers: Record<string, string | undefined>; body: string | null }) => {
  const secret = process.env.ENRICH_SECRET;
  if (event.httpMethod !== "POST" || !secret || event.headers["x-enrich-secret"] !== secret) return { statusCode: 401 };
  const { songId, spotifyReleaseYear, review, firstLine, catalogKind, catalogId } = JSON.parse(event.body ?? "{}");
  const catalog = ["text", "tune", "prayer"].includes(catalogKind) && catalogId && review;
  if (!songId && !catalog) return { statusCode: 400 };
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  if (catalog) {
    await runCatalogReview(admin, catalogKind, catalogId, review);
    return { statusCode: 200 };
  }
  if (review) {
    await runEnrichmentReview(admin, songId, review);
    return { statusCode: 200 };
  }
  if (firstLine) {
    const result = await searchFirstLineOnce(admin, songId).catch((e) => `failed: ${e instanceof Error ? e.message : String(e)}`);
    console.log(`[first-line] ${songId}: ${result}`);
    return { statusCode: 200 };
  }
  try {
    const { decision, usage } = await enrichSong(admin, songId, { spotifyReleaseYear });
    console.log(`[enrich-song] ${songId}: ${Object.keys(decision).join(", ") || "nothing new"} | usage ${JSON.stringify(usage)}`);
    // A song added to a set while it was being filled gets its first-line search now.
    console.log(`[first-line] ${songId}: ${await searchFirstLineIfInSet(admin, songId)}`);
  } catch (e) {
    console.error(`[enrich-song] ${songId} failed: ${e instanceof Error ? e.message : String(e)}`);
  }
  // The page was cached without the song's details while they filled in. Its lists refresh within the hour.
  await requestRefreshFromServer({ songIds: [songId] }).catch((e) => console.error(`[enrich-song] ${songId}: page ${e instanceof Error ? e.message : String(e)}`));
  return { statusCode: 200 };
};
