import { cache } from "react";
import {
  loadBrowseEntity as loadEntity,
  loadBrowseRelated as loadRelated,
  loadBrowseSongs as loadSongs,
  loadSongFilterMeta as loadFilterMeta,
  loadTagHierarchy as loadHierarchy,
  type BrowseKind,
} from "@singjam/core";
import { loadSongFacets as loadFacets } from "@/lib/songFacets";
import { CATALOGUE_LISTS_TAG, supabaseCatalogue } from "@/lib/supabase/catalogue";

export { BROWSE_LIMIT, type BrowseSongRow, type LinkedTag, type BrowseEntity, type BrowseRelatedGroup } from "@singjam/core";

const db = () => supabaseCatalogue(CATALOGUE_LISTS_TAG);

// Public data, read without a session; cached per request so metadata and the page share one load.
export const loadBrowseEntity = cache((kind: BrowseKind, slug: string, traditional = false) => loadEntity(db(), kind, slug, { traditional }));
export const loadBrowseSongs = (songIds: string[], limit: number) => loadSongs(db(), songIds, { limit });
export const loadSongFacets = (songIds: string[]) => loadFacets(db(), songIds);
export const loadSongFilterMeta = (songIds: string[]) => loadFilterMeta(db(), songIds);
export const loadTagHierarchy = () => loadHierarchy(db());
export const loadBrowseRelated = (songIds: string[], self: { kind: BrowseKind; slug: string }) => loadRelated(db(), songIds, self);
