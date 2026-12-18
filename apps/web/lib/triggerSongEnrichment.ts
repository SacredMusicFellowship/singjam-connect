import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { enrichSong, runEnrichmentReview } from "./songEnrichment";
import { searchFirstLineIfInSet, searchFirstLineOnce, songsNeedingFirstLine } from "./firstLineSearch";
import { runCatalogReview } from "./catalogEnrichment";
import type { CatalogKind } from "@singjam/core";

// Deployed builds hand the work to the background function (15-minute limit) —
// work started in-process would be frozen once the response is sent. Netlify's
// build-time NETLIFY/URL variables aren't reliably set inside the Next.js
// handler at runtime, so this keys off the production build instead. Under
// `next dev`, and the production build CI's e2e suite runs (E2E=1), there's no
// function runtime, so the work runs in-process.
async function dispatch(body: Record<string, unknown>, runLocally: (admin: SupabaseClient) => Promise<unknown>) {
  if (process.env.NODE_ENV === "production" && process.env.E2E !== "1") {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://singjam.org";
    try {
      const res = await fetch(`${siteUrl}/.netlify/functions/enrich-song-background`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-enrich-secret": process.env.ENRICH_SECRET ?? "" },
        body: JSON.stringify(body),
      });
      if (res.status !== 202) console.error(`[enrich-song] trigger for ${body.songId ?? body.catalogId} returned ${res.status}`);
    } catch (e) {
      console.error("[enrich-song] trigger failed:", e);
    }
    return;
  }
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  void runLocally(admin).catch((e) => console.error("[enrich-song] local run failed:", e));
}

export async function triggerSongEnrichment(songId: string, spotifyReleaseYear: number | null) {
  await dispatch({ songId, spotifyReleaseYear }, async (admin) => {
    await enrichSong(admin, songId, { spotifyReleaseYear });
    await searchFirstLineIfInSet(admin, songId);
  });
}

// Songs just added to a set: each one without a first line, never searched
// for, gets the web search in the background (firstLineSearch.ts).
export async function triggerFirstLineSearches(admin: SupabaseClient, songIds: string[]) {
  for (const songId of await songsNeedingFirstLine(admin, songIds))
    await dispatch({ songId, firstLine: true }, (local) => searchFirstLineOnce(local, songId));
}

export async function triggerEnrichmentReview(songId: string, requestedAt: string) {
  await dispatch({ songId, review: requestedAt }, (admin) => runEnrichmentReview(admin, songId, requestedAt));
}

// "Suggest improvements" on a text, tune or prayer (catalogEnrichment.ts).
export async function triggerCatalogReview(kind: CatalogKind, id: string, requestedAt: string) {
  await dispatch({ catalogKind: kind, catalogId: id, review: requestedAt }, (admin) => runCatalogReview(admin, kind, id, requestedAt));
}
