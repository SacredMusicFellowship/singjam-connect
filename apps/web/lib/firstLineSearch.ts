import type { SupabaseClient } from "@supabase/supabase-js";
import type { ModelUsage } from "@/lib/enrichmentModels";
import { searchFirstLine } from "@/lib/enrichmentSources";
import { recordEnrichmentUsage } from "@/lib/enrichmentDb";
import { decideSong } from "@/lib/songEnrichment";

// A song's first line is looked for only once people are about to sing it: once a
// song with no first line is in a set, and once per song, found or not
// (songs.first_line_searched_at, migration 263). Every set add, from web or
// native, comes through POST /api/sets/[id]/songs, which starts it.
// A song with a recording artist is decided as the fill decides it, for the
// first line alone: both models say how it starts (no web search, about 1¢) and
// LRCLIB's lyrics confirm it, skipping opening ad-libs. The paid web search
// (about 3–13¢) runs only for a song with no recording artist or credited to
// Traditional: for a known recording Claude won't look up copyrighted lyrics, so
// it found nothing for any of the 37 pop songs backfilled on 2026-12-01.

// A fill that started this long ago without finishing is taken to have died.
const FILL_DEADLINE_MS = 20 * 60 * 1000;

export type FirstLineSearchResult = "found" | "not found" | "skipped";

export async function searchFirstLineOnce(admin: SupabaseClient, songId: string): Promise<FirstLineSearchResult> {
  const { data: song } = await admin
    .from("songs")
    .select("id, title, first_line, first_line_searched_at, enrichment_started_at, enrichment_finished_at, display_artist, song_composers(people(name)), song_lyricists(people(name)), song_recording_artists(position, artists(name))")
    .eq("id", songId)
    .maybeSingle();
  const s = song as any;
  if (!s || s.first_line || s.first_line_searched_at) return "skipped";
  // A fill still running may find the line itself; it runs this search when it ends.
  const started = s.enrichment_started_at ? Date.parse(s.enrichment_started_at) : null;
  const finished = s.enrichment_finished_at ? Date.parse(s.enrichment_finished_at) : null;
  if (started && (!finished || finished < started) && Date.now() - started < FILL_DEADLINE_MS) return "skipped";

  // Claimed by marking it searched first, so two adds at once search only once.
  const { data: claimed } = await admin
    .from("songs")
    .update({ first_line_searched_at: new Date().toISOString() })
    .eq("id", songId)
    .is("first_line", null)
    .is("first_line_searched_at", null)
    .select("id")
    .maybeSingle();
  if (!claimed) return "skipped";

  const artist = [...(s.song_recording_artists ?? [])].sort((a: any, b: any) => (a.position ?? 99) - (b.position ?? 99))[0]?.artists?.name ?? s.display_artist ?? null;
  const writers = [...(s.song_composers ?? []), ...(s.song_lyricists ?? [])]
    .map((r: any) => r.people?.name as string | undefined)
    .filter((n, i, all): n is string => !!n && all.indexOf(n) === i);
  const usage: ModelUsage[] = [];
  let checks: { name: string; ok: boolean }[] = [];
  let line: string | null = null;
  if (artist) {
    const decided = await decideSong(
      { title: s.title, artist, artists: [artist], production: null, wanted: ["first_line"], writers },
      { linksTune: false },
    );
    usage.push(...decided.usage);
    checks = decided.checks;
    line = decided.decision.first_line ?? null;
  }
  if (!line && (!artist || writers.some((w) => /^traditional$/i.test(w)))) {
    const found = await searchFirstLine({ title: s.title, artist, production: null, wanted: ["first_line"], writers }, usage).catch((e) => {
      console.error(`[first-line] ${songId} search failed:`, e instanceof Error ? e.message : e);
      return null;
    });
    line = found?.first_line ?? null;
    checks.push({ name: "Web search", ok: !!found });
  }
  if (line) await admin.from("songs").update({ first_line: line, updated_at: new Date().toISOString() }).eq("id", songId).is("first_line", null);
  await recordEnrichmentUsage(admin, songId, "first_line", usage, checks);
  return line ? "found" : "not found";
}

// The songs just added to a set that still need the search: no first line and never searched.
export async function songsNeedingFirstLine(admin: SupabaseClient, songIds: string[]): Promise<string[]> {
  if (!songIds.length) return [];
  const { data } = await admin.from("songs").select("id").in("id", songIds).is("first_line", null).is("first_line_searched_at", null);
  return (data ?? []).map((r: { id: string }) => r.id);
}

// After a song's fill: a song already in a set and still without a first line gets the search.
export async function searchFirstLineIfInSet(admin: SupabaseClient, songId: string): Promise<FirstLineSearchResult> {
  const { data } = await admin.from("set_songs").select("id").eq("song_id", songId).limit(1).maybeSingle();
  return data ? searchFirstLineOnce(admin, songId) : "skipped";
}
