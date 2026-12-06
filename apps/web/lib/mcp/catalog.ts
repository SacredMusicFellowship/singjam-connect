import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@singjam/core";

// The connector's catalog search. Tag filters go through tag_song_pairs, as the browse
// pages and tag_song_counts do, so "Folk" also finds songs tagged with a kind of folk, and
// a filter's count in song_filter_options matches what the search returns.

type Db = SupabaseClient;

export const TAG_FILTERS = {
  genres: "genre",
  themes: "theme",
  forms: "form",
  cultures: "culture",
  communities: "community",
  languages: "language",
  occasions: "occasion",
  modes: "mode",
  rhythms: "rhythm",
} as const;
export type TagFilter = keyof typeof TAG_FILTERS;
export type Repertoire = "all" | "mine" | "not_mine" | "lead" | "support" | "learn";

export type CatalogSearch = {
  query?: string;
  year_from?: number;
  year_to?: number;
  vibes?: string[];
  tonalities?: string[];
  meters?: string[];
  artists?: string[];
  composers?: string[];
  lyricists?: string[];
  repertoire: Repertoire;
  sort: "popularity" | "title";
  limit: number;
  offset: number;
} & Partial<Record<TagFilter, string[]>>;

export const MAX_PAGE = 50;
const SEARCH_MATCHES = 500;
const BROWSE_PAGE = 200;

type BrowseRow = {
  song_id: string;
  title: string;
  slug: string | null;
  byline: string | null;
  display_artist: string | null;
  year: number | null;
  year_max: number | null;
  genres: string[] | null;
  languages: string[] | null;
  themes: string[] | null;
  cultures: string[] | null;
  forms: string[] | null;
  occasions: string[] | null;
  communities: string[] | null;
  vibe: string | null;
  tonality: string | null;
  meter: string | null;
  popularity: number;
  total_count: number;
};

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`Couldn't load ${what}: ${error?.message ?? "unknown error"}`);
}

const orNull = (values: string[] | undefined) => (values?.length ? values : null);

// Songs carrying any of the named tags of one type (or one of their child tags), or null
// when no tag filter of that type was given. Unknown names come back so the assistant can
// look them up in song_filter_options.
async function songsForTags(db: Db, type: string, names: string[]) {
  const { data, error } = await db.from("tags").select("id, name").eq("type", type);
  if (error) fail("tags", error);
  const wanted = new Set(names.map((n) => n.trim().toLowerCase()));
  const tags = (data ?? []).filter((t) => wanted.has((t.name as string).toLowerCase()));
  const found = new Set(tags.map((t) => (t.name as string).toLowerCase()));
  const unknown = names.filter((n) => !found.has(n.trim().toLowerCase()));
  if (!tags.length) return { ids: new Set<string>(), unknown };
  const { data: pairs, error: pairsError } = await db.rpc("tag_song_pairs", { p_tag_ids: tags.map((t) => t.id) });
  if (pairsError) fail("tagged songs", pairsError);
  return { ids: new Set(((pairs ?? []) as { song_id: string }[]).map((p) => p.song_id)), unknown };
}

function intersect(a: Set<string> | null, b: Set<string>) {
  return a ? new Set([...a].filter((id) => b.has(id))) : b;
}

async function browse(db: Db, input: CatalogSearch, songIds: string[] | null, offset: number, limit: number) {
  const { data, error } = await db.rpc("browse_songs", {
    p_year_min: input.year_from ?? null,
    p_year_max: input.year_to ?? null,
    p_vibes: orNull(input.vibes),
    p_tonalities: orNull(input.tonalities),
    p_meters: orNull(input.meters),
    p_artists: orNull(input.artists),
    p_composers: orNull(input.composers),
    p_lyricists: orNull(input.lyricists),
    p_repertoire: input.repertoire === "all" ? null : input.repertoire,
    p_song_ids: songIds,
    p_sort: input.sort === "title" ? "title_asc" : "popularity",
    p_offset: offset,
    p_limit: limit,
  });
  if (error) fail("songs", error);
  return (data ?? []) as BrowseRow[];
}

export async function searchCatalog(db: Db, userId: string, input: CatalogSearch, siteUrl: string) {
  const limit = Math.min(Math.max(input.limit, 1), MAX_PAGE);
  const offset = Math.max(input.offset, 0);

  let candidates: Set<string> | null = null;
  const unknownTags: Record<string, string[]> = {};
  for (const [key, type] of Object.entries(TAG_FILTERS) as [TagFilter, string][]) {
    const names = input[key];
    if (!names?.length) continue;
    const { ids, unknown } = await songsForTags(db, type, names);
    if (unknown.length) unknownTags[key] = unknown;
    candidates = intersect(candidates, ids);
  }

  // With a query, matches keep the search's relevance order; filters then narrow them.
  let relevance: string[] | null = null;
  if (input.query?.trim()) {
    const { data, error } = await db.rpc("search_songs", { q: input.query.trim(), limit_n: SEARCH_MATCHES });
    if (error) fail("songs", error);
    relevance = ((data ?? []) as { song_id: string }[]).map((r) => r.song_id);
    candidates = intersect(candidates, new Set(relevance));
  }

  let rows: BrowseRow[];
  let total: number;
  if (candidates && candidates.size === 0) {
    rows = [];
    total = 0;
  } else if (relevance) {
    const ids = [...candidates!];
    const all: BrowseRow[] = [];
    for (let from = 0; ; from += BROWSE_PAGE) {
      const page = await browse(db, input, ids, from, BROWSE_PAGE);
      all.push(...page);
      if (page.length < BROWSE_PAGE) break;
    }
    const rank = new Map(relevance.map((id, i) => [id, i]));
    if (input.sort !== "title") all.sort((a, b) => rank.get(a.song_id)! - rank.get(b.song_id)!);
    total = all.length;
    rows = all.slice(offset, offset + limit);
  } else {
    const ids = candidates ? [...candidates] : null;
    rows = await browse(db, input, ids, offset, limit);
    total = rows[0]?.total_count ?? (offset > 0 ? (await browse(db, input, ids, 0, 1))[0]?.total_count ?? 0 : 0);
  }

  const confidence = new Map<string, string>();
  if (rows.length) {
    const { data, error } = await db.from("user_songs").select("song_id, confidence").eq("user_id", userId).in("song_id", rows.map((r) => r.song_id));
    if (error) fail("your repertoire", error);
    for (const r of data ?? []) confidence.set(r.song_id as string, r.confidence as string);
  }

  const nonEmpty = (v: string[] | null) => (v?.length ? v : undefined);
  return {
    total_count: total,
    limit,
    offset,
    has_more: offset + rows.length < total,
    ...(Object.keys(unknownTags).length ? { unknown_filter_values: unknownTags, note: "Not SingJam values; see song_filter_options." } : {}),
    songs: rows.map((r) => ({
      song_id: r.song_id,
      title: r.title,
      by: r.byline ?? r.display_artist,
      year: r.year,
      ...(r.year_max != null && r.year_max !== r.year ? { year_to: r.year_max } : {}),
      genres: nonEmpty(r.genres),
      forms: nonEmpty(r.forms),
      themes: nonEmpty(r.themes),
      occasions: nonEmpty(r.occasions),
      cultures: nonEmpty(r.cultures),
      communities: nonEmpty(r.communities),
      languages: nonEmpty(r.languages),
      tonality: r.tonality ?? undefined,
      meter: r.meter ?? undefined,
      vibe: r.vibe ?? undefined,
      members_who_know_it: Number(r.popularity),
      your_confidence: confidence.get(r.song_id),
      url: `${siteUrl}/songs/${r.slug ?? r.song_id}`,
    })),
  };
}

function countBy(values: (string | null)[]) {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, songs]) => ({ name, songs }));
}

export async function songFilterOptions(db: Db) {
  const [tags, counts, songs] = await Promise.all([
    fetchAllRows<{ id: string; name: string; type: string }>((from, to) => db.from("tags").select("id, name, type").order("id").range(from, to)),
    db.rpc("tag_song_counts"),
    fetchAllRows<{ vibe: string | null; tonality: string | null; meter: string | null }>((from, to) =>
      db.from("songs").select("vibe, tonality, meter").order("id").range(from, to),
    ),
  ]);
  if (counts.error) fail("tag counts", counts.error);
  const songsByTag = new Map(((counts.data ?? []) as { tag_id: string; songs: number }[]).map((c) => [c.tag_id, c.songs]));

  const byType = Object.fromEntries(
    (Object.entries(TAG_FILTERS) as [TagFilter, string][]).map(([key, type]) => [
      key,
      tags
        .filter((t) => t.type === type && (songsByTag.get(t.id) ?? 0) > 0)
        .map((t) => ({ name: t.name, songs: songsByTag.get(t.id)! }))
        .sort((a, b) => b.songs - a.songs || a.name.localeCompare(b.name)),
    ]),
  );
  return {
    total_songs: songs.length,
    note: "A tag's count includes songs tagged with a narrower kind of it, as its filter in search_songs does. A song can have several values, so one list's counts can add up to more than total_songs.",
    ...byType,
    vibes: countBy(songs.map((s) => s.vibe)),
    tonalities: countBy(songs.flatMap((s) => (s.tonality ?? "").split(/,\s*/))),
    meters: countBy(songs.map((s) => s.meter)),
  };
}
