import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@singjam/core";
import { CATALOGUE_LISTS_TAG, CATALOGUE_TAG, songTag } from "@/lib/supabase/catalogue";

type Change = { id: number; song_ids: string[] | null; song_pages_only: boolean };
type SongRow = { id: string; slug: string | null; text_id: string | null; tune_id: string | null };

export type CatalogueRefresh = { changes: number; songs: number; lists: boolean; everything: boolean };

// Past this many songs, refreshing every page is less work than labelling each one. Pages only
// render again when someone next visits them.
const MAX_SONGS = 200;
// changed_at is when the change's transaction began. A big catalogue load can take minutes after that
// before a build could read it, and the two clocks can differ.
const BUILD_MARGIN_MS = 15 * 60 * 1000;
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

// The changes this deploy still has to refresh. Each is refreshed once, with one exception: a
// change made after this deploy's build began, but refreshed by another deploy. This deploy's
// ready-made pages may hold the old content, so it refreshes them too.
function changesToDo(db: SupabaseClient, build: string | undefined) {
  const query = db.from("catalogue_changes").select("id, song_ids, song_pages_only");
  if (!build) return query.is("refreshed_at", null);
  const since = new Date(Date.parse(build) - BUILD_MARGIN_MS).toISOString();
  return query.or(`refreshed_at.is.null,and(changed_at.gte."${since}",refreshed_build.neq."${build}")`);
}

// Refreshes the pages for every change still to do, then marks those changes as handled. If a read
// fails they stay unmarked, so the next run retries them. A cache clear that fails can't be seen
// here (Next.js sends it after this returns): the pages' weekly expiry covers that, and a page
// that was being rendered during the save. `everything` refreshes the whole catalogue, whatever
// the log says.
export async function refreshCatalogue(db: SupabaseClient, { everything = false } = {}): Promise<CatalogueRefresh> {
  const build = process.env.BUILD_STARTED_AT;
  const changes = await fetchAllRows<Change>((f, t) => changesToDo(db, build).order("id").range(f, t));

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

  for (const part of chunks(changes.map((c) => c.id))) {
    const { error } = await db.from("catalogue_changes").update({ refreshed_at: new Date().toISOString(), refreshed_build: build ?? null }).in("id", part);
    if (error) throw error;
  }
  return { changes: changes.length, songs, lists: all || lists, everything: all };
}
