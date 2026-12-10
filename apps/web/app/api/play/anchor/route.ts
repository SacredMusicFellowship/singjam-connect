import { NextRequest, NextResponse } from "next/server";
import type { StuckSong } from "../stuck/route";
import { artistGenres, dealAnchored, fetchAllRows, isTimeless, STUCK_SOURCES, type CatalogSong, type StuckSource } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Song = CatalogSong & { slug: string };
let cache: { at: number; songs: Song[] } | null = null;

async function catalog(): Promise<Song[]> {
  if (cache && Date.now() - cache.at < 3600_000) return cache.songs;
  const sb = supabaseAnon();
  const rows = await fetchAllRows<any>((from, to) =>
    sb.from("songs").select("id, slug, title, display_artist, year_written, song_tags(tags(type, name)), song_recording_artists(year)").order("id").range(from, to),
  );
  // Only the count per song leaves this function, never who has it.
  const admin = supabaseAdmin();
  const held = await fetchAllRows<{ song_id: string }>((from, to) => admin.from("user_songs").select("song_id").order("user_id").order("song_id").range(from, to));
  const known = new Map<string, number>();
  for (const h of held) known.set(h.song_id, (known.get(h.song_id) ?? 0) + 1);
  const songs = rows.map((r): Song => {
    const tags: { type: string; name: string }[] = (r.song_tags ?? []).map((t: any) => t.tags).filter(Boolean);
    const of = (type: string) => [...new Set(tags.filter((t) => t.type === type).map((t) => t.name))];
    // The year a song was everywhere: its earliest recording, which is usually the hit.
    const years = (r.song_recording_artists ?? []).map((x: any) => x.year).filter((y: unknown): y is number => typeof y === "number");
    const recordingYear = years.length ? Math.min(...years) : null;
    const genres = of("genre");
    const forms = of("form");
    const timeless = isTimeless({ genres, forms, recordingYear, writtenYear: r.year_written ?? null });
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      artist: r.display_artist ?? null,
      year: timeless ? null : recordingYear,
      timeless,
      genres,
      themes: of("theme"),
      forms,
      cultures: of("culture"),
      occasions: of("occasion"),
      communities: of("community"),
      known: known.get(r.id) ?? 0,
    };
  });
  cache = { at: Date.now(), songs };
  return songs;
}

const strings = (v: unknown, max: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max) : []);

// Public: deals library songs anchored to the song stuck in someone's head, and
// says what we know of that song (its popular year, or that it's timeless).
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : null;
  const artist = typeof body.artist === "string" ? body.artist.slice(0, 200) : null;
  const source = STUCK_SOURCES.some((s) => s.id === body.source) ? (body.source as StuckSource) : undefined;
  const probe = (Array.isArray(body.probe) ? body.probe : []).filter((d: unknown): d is number => Number.isInteger(d)).slice(0, 2);

  const songs = await catalog();
  const own = id ? songs.find((s) => s.id === id) : undefined;
  // A song we don't have yet: Spotify's year, and the artist's genres from songs we do have.
  const song = own
    ? { year: own.year, timeless: own.timeless, genres: own.genres }
    : { year: Number.isInteger(body.year) ? body.year : null, timeless: false, genres: artistGenres(songs, artist) };
  const cards = dealAnchored(songs, {
    id, artist, ...song,
    forms: own?.forms, cultures: own?.cultures, occasions: own?.occasions, communities: own?.communities,
    source, probe, liked: strings(body.liked, 5), exclude: strings(body.exclude, 1000),
  });
  return NextResponse.json({ song, cards });
}

// Public: for "Can't think of one?", six of the songs members know best, mixed fresh each time.
export async function GET() {
  const top = (await catalog()).filter((s) => (s.known ?? 0) > 0).sort((a, b) => (b.known ?? 0) - (a.known ?? 0)).slice(0, 60);
  for (let i = top.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [top[i], top[j]] = [top[j], top[i]];
  }
  const songs: StuckSong[] = top.slice(0, 6).map((s) => ({ id: s.id, slug: s.slug, title: s.title, artist: s.artist, year: s.year, image: null, spotify_url: null }));
  return NextResponse.json({ songs }, { headers: { "Cache-Control": "no-store" } });
}
