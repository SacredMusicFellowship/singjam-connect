import { cache } from "react";
import {
  loadBrowseEntity as loadEntity,
  loadBrowseRelated as loadRelated,
  loadBrowseSongs as loadSongs,
  type BrowseKind,
  type CollectionRef,
} from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";

export { BROWSE_LIMIT, type BrowseSongRow, type LinkedTag, type BrowseEntity, type BrowseRelatedGroup } from "@singjam/core";

// Public data, read without a session; cached per request so metadata and the page share one load.
export const loadBrowseEntity = cache((kind: BrowseKind, slug: string, traditional = false) => loadEntity(supabaseAnon(), kind, slug, { traditional }));
export const loadBrowseSongs = (songIds: string[]) => loadSongs(supabaseAnon(), songIds);
export const loadBrowseRelated = (songIds: string[], self: { kind: BrowseKind; slug: string }) => loadRelated(supabaseAnon(), songIds, self);

// A text's or tune's own "In" line (migration 315).
export async function loadBookRefs(kind: "text" | "tune", id: string): Promise<CollectionRef[]> {
  const { data } = await supabaseAnon().rpc("collection_entries_for", kind === "text" ? { p_text_id: id } : { p_tune_id: id });
  return (data as CollectionRef[] | null) ?? [];
}
