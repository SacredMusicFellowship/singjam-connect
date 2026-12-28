import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@singjam/core";
import { CATALOGUE_LISTS_TAG, CATALOGUE_TAG, songTag } from "@/lib/supabase/catalogue";

type Change = { id: number; changed_at: string; song_ids: string[] | null; song_pages_only: boolean };
type SongRow = { id: string; slug: string | null; text_id: string | null; tune_id: string | null };

export type CatalogueRefresh = { changes: number; songs: number; lists: boolean; everything: boolean };

// Past this many songs, refreshing every page is less work than labelling each one. Pages only
// render again when someone next visits them.
const MAX_SONGS = 200;
// A change this recent is refreshed now but stays to do, so a later run refreshes it once more.
// Two things can still hold the old content: a page that was being rendered during the save, and
// a deploy that was being built, whose ready-made pages go live afterwards.
const SETTLED_AFTER_MS = 20 * 60 * 1000;
// Ids and uuids go in the query's URL, which has a length limit.
const CHUNK = 100;

const chunks = <T,>(list: T[]) => Array.from({ length: Math.ceil(list.length / CHUNK) }, (_, i) => list.slice(i * CHUNK, (i + 1) * CHUNK));

async function songRows(db: SupabaseClient, column: "id" | "text_id" | "tune_id", values: string[]): Promise<SongRow[]> {
  const pages = await Promise.all(chunks(values).map((part) =>
    fetchAllRows<SongRow>((f, t) => db.from("songs").select("id, slug, text_id, tune_id").in(column, part).order("id").range(f, t))));
  return pages.flat();
}

const distinct = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];

// A song's page is cached under every address it has been opened at: its id and old slugs carry
// the song's tag. Its current slug is refreshed by path too, because a page opened before the
// song existed knows no song.
function refreshPages(ids: Iterable<string>, rows: SongRow[]) {
  for (const id of ids) revalidateTag(songTag(id));
  for (const { slug } of rows) if (slug) revalidatePath(`/songs/${slug}`);
}

export async function refreshSongPages(db: SupabaseClient, songIds: string[]) {
  refreshPages(songIds, await songRows(db, "id", songIds));
}

// Refreshes the pages for every logged change that hasn't been handled yet, then marks those
// changes as handled once they're old enough (SETTLED_AFTER_MS). If anything fails first they stay unmarked, so the next run retries them;
// refreshing a page twice does no harm. `everything` refreshes the whole catalogue, whatever the
// log says.
export async function refreshCatalogue(db: SupabaseClient, { everything = false } = {}): Promise<CatalogueRefresh> {
  const changes = await fetchAllRows<Change>((f, t) =>
    db.from("catalogue_changes").select("id, changed_at, song_ids, song_pages_only").is("refreshed_at", null).order("id").range(f, t));

  const lists = changes.some((c) => !c.song_pages_only);
  const changed = distinct(changes.flatMap((c) => c.song_ids ?? []));
  let all = everything || changes.some((c) => c.song_ids === null) || changed.length > MAX_SONGS;
  let songs = 0;

  if (!all && changed.length) {
    const rows = await songRows(db, "id", changed);
    // A song's page links the other songs that share its text or tune, so they refresh with it.
    const shown = new Set(changes.filter((c) => !c.song_pages_only).flatMap((c) => c.song_ids ?? []));
    const linking = rows.filter((r) => shown.has(r.id));
    const related = (await Promise.all([
      songRows(db, "text_id", distinct(linking.map((r) => r.text_id))),
      songRows(db, "tune_id", distinct(linking.map((r) => r.tune_id))),
    ])).flat();
    const ids = new Set([...changed, ...related.map((r) => r.id)]);
    all = ids.size > MAX_SONGS;
    if (!all) {
      refreshPages(ids, [...new Map([...rows, ...related].map((r) => [r.id, r])).values()]);
      songs = ids.size;
    }
  }
  if (all) revalidateTag(CATALOGUE_TAG);
  else if (lists) revalidateTag(CATALOGUE_LISTS_TAG);

  const settled = changes.filter((c) => Date.now() - Date.parse(c.changed_at) >= SETTLED_AFTER_MS);
  for (const part of chunks(settled.map((c) => c.id))) {
    const { error } = await db.from("catalogue_changes").update({ refreshed_at: new Date().toISOString() }).in("id", part);
    if (error) throw error;
  }
  return { changes: changes.length, songs, lists: all || lists, everything: all };
}
