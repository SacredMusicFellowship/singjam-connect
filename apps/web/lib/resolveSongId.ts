import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid } from "@singjam/core";

// A song is addressed by its id or by any slug it has had: the current one, or
// an older one kept in song_slug_history after a title or credit change.
export async function resolveSongId(db: SupabaseClient, slugOrId: string): Promise<string | null> {
  // Lowercase, as the database writes it: the page is cached under this id (songTag).
  if (isUuid(slugOrId)) return slugOrId.toLowerCase();
  // Postgres refuses these (only scanners send them), so there is no such song.
  if (/[\u0000-\u001f]|%[01][0-9a-f]/i.test(slugOrId)) return null;
  const { data, error } = await db.rpc("resolve_song_slug", { p_slug: slugOrId });
  if (error) throw error;
  return (data as string | null) ?? null;
}
