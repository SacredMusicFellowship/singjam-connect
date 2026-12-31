import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  deriveSongFacets, expandFilterState, groupWordsOnlyTexts, keepSettingsTogether, loadBrowseEntity, MULTI_FILTER_DIMS, pageCount, songMatchesFilters,
  type BrowseKind, type BrowseSongRow, type SongFacets, type TagHierarchy,
} from "@singjam/core";
import { browseRpcParams } from "@/lib/browseSongsParams";
import { loadSongFacets } from "@/lib/songFacets";
import { isNarrowed, noFilters, type SongListQuery } from "@/lib/songListQuery";
import { supabaseBrowser } from "@/lib/supabase/client";

// What a cached browse page carries: its first songs, and the filter counts for all of them.
export type SongListSource = {
  kind: BrowseKind;
  slug: string;
  traditional: boolean;
  total: number;
  songs: BrowseSongRow[];
  roles: Record<string, string>;
  wordsOnly: string[];
  // Null when `songs` is every song: the counts come from those.
  facets: SongFacets | null;
  hierarchy: TagHierarchy;
};

export type SongListPage = Pick<SongListSource, "songs" | "total" | "roles" | "wordsOnly"> & { facets: SongFacets };

type Loaded = SongListPage & { key: string; narrowKey: string };

const compare = { title_asc: (a: BrowseSongRow, b: BrowseSongRow) => a.title.localeCompare(b.title), title_desc: (a: BrowseSongRow, b: BrowseSongRow) => b.title.localeCompare(a.title) };

// As the page draws them: settings of one text together, and a songwriter's words once.
export const songItems = (songs: BrowseSongRow[], wordsOnly: string[]) =>
  groupWordsOnlyTexts(keepSettingsTogether(songs, (s) => s.card_identity?.text_slug), new Set(wordsOnly));

// One page worked out from the songs already here. Words sung to several melodies count once,
// as in the page's header.
export function pageFromSongs(source: SongListSource, query: SongListQuery, known: ReadonlyMap<string, unknown>): SongListPage {
  const songs = query.hideMine ? source.songs.filter((s) => !known.has(s.song_id)) : source.songs;
  const wanted = expandFilterState(query.filters, source.hierarchy);
  const matching = songs.filter((s) => songMatchesFilters(s, wanted));
  if (query.sort !== "popularity") matching.sort(compare[query.sort]);
  const items = songItems(matching, source.wordsOnly);
  const from = (query.page - 1) * query.size;
  return {
    songs: items.slice(from, from + query.size).flatMap((i) => ("text" in i ? i.text.rows : [i.song])), total: items.length, roles: source.roles, wordsOnly: source.wordsOnly,
    facets: deriveSongFacets(songs, query.filters, source.hierarchy),
  };
}

// The part of a page to ask the database for when nothing narrows the list. The order changes as
// people add songs and the cached page can be days old, so its songs stay first and the rest
// follow: none is skipped or shown twice.
export function restOfPage(source: Pick<SongListSource, "songs">, songIds: string[], offset: number, size: number) {
  const cached = new Set(source.songs.map((s) => s.song_id));
  const head = source.songs.slice(offset, offset + size);
  const ids = songIds.filter((id) => !cached.has(id));
  return { head, ids, offset: Math.max(0, offset - source.songs.length), limit: size - head.length, total: source.songs.length + ids.length };
}

// Pages loaded during this visit, so Back from a song draws the list at its full height at
// once and the browser can return to the same place. Each is still loaded again.
const remembered = new Map<string, Loaded>();
const REMEMBER = 20;
function remember(name: string, page: Loaded) {
  remembered.delete(name);
  remembered.set(name, page);
  if (remembered.size > REMEMBER) remembered.delete(remembered.keys().next().value!);
}

// The songs for one page of a browse page's list. The cached page answers what it can (its
// first songs, or everything on a short list); the rest comes straight from the database.
export function useSongList(source: SongListSource, query: SongListQuery, { known, added }: {
  // The viewer's songs, and how many they've added here ("Hide my songs" drops those too).
  known: ReadonlyMap<string, unknown>;
  added: number;
}): SongListPage & { loading: boolean; error: string | null; retry: () => void } {
  const complete = source.facets === null;
  const narrowed = isNarrowed(query);
  const offset = (query.page - 1) * query.size;
  const here = complete || (!narrowed && query.sort === "popularity" && offset + query.size <= source.songs.length);

  const wanted = useMemo(() => expandFilterState(query.filters, source.hierarchy), [query.filters, source.hierarchy]);
  const tags = Object.fromEntries(MULTI_FILTER_DIMS.map((dim) => [dim, [...wanted[dim]]])) as Record<(typeof MULTI_FILTER_DIMS)[number], string[]>;
  const filters = {
    ...tags, vibe: wanted.vibe, tonality: wanted.tonality, meter: wanted.meter, yearMin: wanted.yearMin, yearMax: wanted.yearMax,
    excludeMine: query.hideMine, sort: query.sort,
  };
  const narrowKey = JSON.stringify({ ...filters, sort: null, added: query.hideMine ? added : 0 });
  const key = JSON.stringify([filters, offset, query.size]);
  const name = JSON.stringify([source.kind, source.slug, source.traditional, key]);

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const entity = useRef<ReturnType<typeof loadBrowseEntity> | null>(null);
  const latest = useRef({ filters, loaded });
  latest.current = { filters, loaded };

  useEffect(() => {
    if (here) return;
    let live = true;
    const { filters, loaded } = latest.current;
    const db = supabaseBrowser();
    (async () => {
      entity.current ??= loadBrowseEntity(db, source.kind, source.slug, { traditional: source.traditional });
      const page = await entity.current;
      if (!page) throw new Error("This page is gone.");
      const part = !narrowed && filters.sort === "popularity"
        ? restOfPage(source, page.songIds, offset, query.size)
        : { head: [], ids: page.songIds, offset, limit: query.size, total: page.songIds.length };
      const [rows, facets] = await Promise.all([
        db.rpc("browse_songs", { ...browseRpcParams(filters, part.offset, part.limit), p_song_ids: part.ids }),
        !narrowed ? null : loaded?.narrowKey === narrowKey ? loaded.facets : loadSongFacets(db, page.songIds, filters),
      ]);
      if (rows.error) throw rows.error;
      if (!live) return;
      const next: Loaded = {
        key, narrowKey, songs: [...part.head, ...((rows.data ?? []) as BrowseSongRow[])], facets: facets ?? source.facets!, total: facets?.total ?? part.total,
        roles: Object.fromEntries(page.roles), wordsOnly: [...(page.wordsOnly ?? [])],
      };
      remember(name, next);
      setLoaded(next);
    })().catch(() => {
      if (!live) return;
      entity.current = null;
      setFailed(key);
    });
    // Leaving a page that failed forgets the failure, so coming back shows it loading.
    return () => { live = false; setFailed(null); };
  }, [here, key, name, narrowKey, narrowed, offset, query.size, source, attempt]);

  const retry = useCallback(() => { setFailed(null); setAttempt((n) => n + 1); }, []);

  const own = useMemo<SongListPage | null>(() => {
    if (complete) return pageFromSongs(source, query, known);
    return here ? { songs: source.songs.slice(offset, offset + query.size), total: source.total, roles: source.roles, wordsOnly: source.wordsOnly, facets: source.facets! } : null;
  }, [complete, here, source, query, known, offset]);
  if (own) return { ...own, loading: false, error: null, retry };

  const page = loaded?.key === key ? loaded : remembered.get(name);
  const current = !!page;
  const error = !current && failed === key;
  // Until this page arrives, the last one's counts keep the filters and page numbers in place.
  const held = page ?? loaded ?? { songs: source.songs, total: source.total, roles: source.roles, wordsOnly: source.wordsOnly, facets: source.facets! };
  return {
    songs: current ? held.songs : [], total: held.total, roles: held.roles, wordsOnly: held.wordsOnly, facets: held.facets,
    loading: !current && !error, error: error ? "Could not load songs." : null, retry,
  };
}

// A page past the end (an old link, or a filter that left fewer) goes to the last one.
export const lastPage = (total: number, query: SongListQuery) => Math.min(query.page, pageCount(total, query.size));

export const clearedFilters = (query: SongListQuery): SongListQuery => ({ ...query, filters: noFilters(), page: 1 });
