import { browsePath, KIND_LABEL, UNKNOWN_RECORDING_ARTIST, type BrowseKind } from "./browsePaths";

export const ENTITY_SEARCH_LIMIT = 5;

export type BrowseEntityMatch = { kind: Exclude<BrowseKind, "scripture">; key: string; name: string; song_count: number; family?: string | null };
export type BrowseEntityRow = { id: string; href: string; name: string; detail: string };

// A Song Library search row linking a browse page: "Woody Guthrie",
// "Songwriter · 7 songs". href is the web path (native maps it with nativeBrowseHref).
// A maqam or usul says its family ("Maqam · 3 songs"), as its song cards do;
// a family named in the plural ("Church modes") falls back to the kind.
export function browseEntityRow(m: BrowseEntityMatch): BrowseEntityRow {
  const label = m.family && !m.family.endsWith("s") ? m.family : KIND_LABEL[m.kind];
  return {
    id: `${m.kind}:${m.key}`,
    href: browsePath(m.kind, m.key),
    name: m.name,
    detail: `${label} · ${m.song_count} song${m.song_count === 1 ? "" : "s"}`,
  };
}

// Tunes, texts, songwriters, recording artists, shows and tags whose names
// match (search_browse_entities, migrations 241 and 261), best match first.
export async function searchBrowseEntities(db: any, q: string): Promise<BrowseEntityRow[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const { data, error } = await db.rpc("search_browse_entities", { q: trimmed, limit_n: ENTITY_SEARCH_LIMIT });
  if (error) throw error;
  return ((data ?? []) as BrowseEntityMatch[])
    .filter((match) => match.kind !== "artist" || match.name !== UNKNOWN_RECORDING_ARTIST)
    .map(browseEntityRow);
}
