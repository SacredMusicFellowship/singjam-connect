import { NextRequest, NextResponse } from "next/server";
import { artistGenres, dealAnchored, fetchAllRows, STUCK_FEELINGS, type CatalogSong, type StuckFeeling } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";

const FOLK_GENRES = ["Folk", "Spiritual"];
// The year a song was everywhere: its earliest recording, which is usually the hit.
const firstRecording = (r: any): number | null => {
  const years = (r.song_recording_artists ?? []).map((x: any) => x.year).filter((y: unknown): y is number => typeof y === "number");
  return years.length ? Math.min(...years) : null;
};
let cache: { at: number; songs: CatalogSong[] } | null = null;

async function catalog(): Promise<CatalogSong[]> {
  if (cache && Date.now() - cache.at < 3600_000) return cache.songs;
  const sb = supabaseAnon();
  const rows = await fetchAllRows<any>((from, to) =>
    sb.from("songs").select("id, title, display_artist, year, year_written, song_tags(tags(type, name)), song_recording_artists(year)").order("id").range(from, to),
  );
  const songs = rows.map((r): CatalogSong => {
    const tags: { type: string; name: string }[] = (r.song_tags ?? []).map((t: any) => t.tags).filter(Boolean);
    const genres = tags.filter((t) => t.type === "genre").map((t) => t.name);
    return {
      id: r.id,
      title: r.title,
      artist: r.display_artist ?? null,
      year: firstRecording(r) ?? r.year ?? (r.year_written >= 1900 ? r.year_written : null),
      genres,
      themes: tags.filter((t) => t.type === "theme").map((t) => t.name),
      folk: genres.some((g) => FOLK_GENRES.includes(g)) || (!!r.year_written && r.year_written <= 1930),
    };
  });
  cache = { at: Date.now(), songs };
  return songs;
}

// Public: deals library songs anchored to the song stuck in someone's head.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : null;
  const artist = typeof body.artist === "string" ? body.artist.slice(0, 200) : null;
  const year = Number.isInteger(body.year) ? body.year : null;
  const feeling = STUCK_FEELINGS.some((f) => f.id === body.feeling) ? (body.feeling as StuckFeeling) : undefined;
  const liked = Array.isArray(body.liked) ? body.liked.filter((g: unknown) => typeof g === "string").slice(0, 5) : [];
  const exclude = Array.isArray(body.exclude) ? body.exclude.filter((x: unknown) => typeof x === "string").slice(0, 1000) : [];

  const songs = await catalog();
  const own = id ? songs.find((s) => s.id === id) : undefined;
  const genres = own?.genres.length ? own.genres : artistGenres(songs, artist);
  const cards = dealAnchored(songs, { id, artist, year: year ?? own?.year ?? null, genres, feeling, liked, exclude });
  return NextResponse.json({ genres, cards });
}
