import { cache } from "react";
import {
  loadBrowseEntity as loadEntity,
  loadBrowseRelated as loadRelated,
  loadBrowseSongs as loadSongs,
  type BrowseKind,
} from "@singjam/core";
import { CATALOGUE_LISTS_TAG, supabaseCatalogue } from "@/lib/supabase/catalogue";

export { BROWSE_LIMIT, type BrowseSongRow, type LinkedTag, type BrowseEntity, type BrowseRelatedGroup } from "@singjam/core";

const db = () => supabaseCatalogue(CATALOGUE_LISTS_TAG);

// Public data, read without a session; cached per request so metadata and the page share one load.
export const loadBrowseEntity = cache((kind: BrowseKind, slug: string, traditional = false) => loadEntity(db(), kind, slug, { traditional }));
export const loadBrowseSongs = (songIds: string[]) => loadSongs(db(), songIds);
export const loadBrowseRelated = (songIds: string[], self: { kind: BrowseKind; slug: string }) => loadRelated(db(), songIds, self);
