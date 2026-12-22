import { cache } from "react";
import { compareEntryOrder } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";

export type CollectionEntryRow = {
  // The collection_entries row's own id: the unique key, since the same song
  // can legitimately appear twice in a book (e.g. under two topical headings).
  id: string;
  number: string | null;
  page: string | null;
  titleAsPrinted: string | null;
  songId: string;
};

export type CollectionPage = {
  name: string;
  slug: string;
  edition: string | null;
  kind: string;
  publisher: string | null;
  year: number | null;
  notes: string | null;
  entries: CollectionEntryRow[];
};

// A book's own page (migration 208 for collections/collection_entries, 315 for
// the song/text/tune "In" line this is linked from): its songs, in the book's
// own order (hymn number, or page where it numbers by page instead). A book
// only shows entries that are an actual song: a words- or tune-only entry
// (no setting in the catalog yet) isn't a song to add or jam on, so it's left
// off this list.
export const loadCollectionPage = cache(async (slug: string): Promise<CollectionPage | null> => {
  const supabase = supabaseAnon();
  const { data: collection } = await supabase
    .from("collections")
    .select("id, slug, name, edition, kind, publisher, year, notes")
    .eq("slug", slug)
    .maybeSingle();
  if (!collection) return null;

  const { data: rows } = await supabase
    .from("collection_entries")
    .select("id, number, page, title_as_printed, song_id")
    .eq("collection_id", (collection as any).id)
    .not("song_id", "is", null);

  const entries: CollectionEntryRow[] = ((rows ?? []) as any[])
    .map((r) => ({ id: r.id, number: r.number, page: r.page, titleAsPrinted: r.title_as_printed, songId: r.song_id as string }))
    .sort(compareEntryOrder);

  return {
    name: (collection as any).name,
    slug: (collection as any).slug,
    edition: (collection as any).edition,
    kind: (collection as any).kind,
    publisher: (collection as any).publisher,
    year: (collection as any).year,
    notes: (collection as any).notes,
    entries,
  };
});
