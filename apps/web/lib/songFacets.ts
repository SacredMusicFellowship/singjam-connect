import * as z from "zod/mini";
import type { SongFacets } from "@singjam/core";
import { browseRpcParams, type BrowseFilters } from "@/lib/browseSongsParams";

const options = z.array(z.object({ value: z.string(), count: z.number() }));

const songFacetsSchema = z.object({
  total: z.number(),
  year_min: z.nullable(z.number()),
  year_max: z.nullable(z.number()),
  options: z.partial(z.object({
    genres: options, forms: options, occasions: options, communities: options, cultures: options, languages: options, themes: options,
    vibes: options, tonalities: options, meters: options,
  })),
});

// The filter counts for a list of songs, from the database (migration 325).
export async function loadSongFacets(db: any, songIds: string[], filters?: BrowseFilters): Promise<SongFacets> {
  const { p_sort, p_offset, p_limit, ...params } = filters ? browseRpcParams(filters, 0, 1) : ({} as any);
  const { data, error } = await db.rpc("song_facets", { ...params, p_song_ids: songIds });
  if (error) throw error;
  return songFacetsSchema.parse(data);
}
