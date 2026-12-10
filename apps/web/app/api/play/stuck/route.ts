import { NextRequest, NextResponse } from "next/server";
import { isSameArtistSpelling, isSameTitle } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";
import { getSpotifyToken } from "@/lib/spotify";

export type StuckSong = {
  id: string | null;
  slug: string | null;
  title: string;
  artist: string | null;
  year: number | null;
  image: string | null;
  spotify_url: string | null;
};

const MAX = 6;

// Public: the game's opening question searches as a stranger types. Library songs
// come first; Spotify fills in songs we don't have yet, which are only added to the
// library (and enriched) once the person saves their songbook.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 80) return NextResponse.json({ songs: [] });

  const { data } = await supabaseAnon().rpc("search_songs", { q, limit_n: 4 });
  const library: StuckSong[] = ((data ?? []) as any[]).map((r) => ({
    id: r.song_id,
    slug: r.slug,
    title: r.title,
    artist: r.display_artist ?? null,
    // Only a recording's year is shown: a library song's own year can be when it was written (Wellerman, 1850).
    year: null,
    image: null,
    spotify_url: r.spotify_track_id ? `https://open.spotify.com/track/${r.spotify_track_id}` : null,
  }));

  const token = await getSpotifyToken();
  let spotify: StuckSong[] = [];
  if (token) {
    const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=8`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const items: any[] = res.ok ? (await res.json()).tracks?.items ?? [] : [];
    const seen = new Set<string>();
    // Obscure uploads (freestyles, soundalikes) crowd out the song someone means.
    spotify = items.filter((t) => (t.popularity ?? 0) >= 30).flatMap((t) => {
      const title = String(t.name ?? "").replace(/\s+-\s+.*(remaster|version|edit|mix|live).*$/i, "").trim();
      const artist = t.artists?.[0]?.name ?? null;
      const key = `${title.toLowerCase()}|${(artist ?? "").toLowerCase()}`;
      if (!title || seen.has(key)) return [];
      seen.add(key);
      return [{
        id: null,
        slug: null,
        title,
        artist,
        year: parseInt(t.album?.release_date?.slice(0, 4)) || null,
        image: t.album?.images?.find((i: any) => i.width && i.width <= 320)?.url ?? t.album?.images?.[0]?.url ?? null,
        spotify_url: t.external_urls?.spotify ?? null,
      }];
    });
  }

  // A Spotify track we already have lends its cover art to our song instead of showing twice.
  for (const song of library) {
    const twin = spotify.find((s) => isSameTitle(s.title, song.title) && (!song.artist || !s.artist || isSameArtistSpelling(song.artist.split(", ")[0], s.artist)));
    if (twin) {
      song.image = twin.image;
      song.year ??= twin.year;
      spotify = spotify.filter((s) => s !== twin);
    }
  }

  // Covers share a title with the song they cover: the first one found (ours, or Spotify's most popular) stands for it.
  const songs: StuckSong[] = [];
  for (const song of [...library, ...spotify]) {
    if (song.id || !songs.some((s) => isSameTitle(s.title, song.title))) songs.push(song);
  }
  songs.splice(MAX);
  return NextResponse.json({ songs }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
