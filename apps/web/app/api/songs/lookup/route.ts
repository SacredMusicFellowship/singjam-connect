import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseFromBearer } from "@/lib/supabase/bearer";
import { supabaseAdmin as admin } from "@/lib/supabase/admin";
import { findExistingSong, findKnownArtist, findOnSpotify, findOnYouTube, findTextTunes, spotifyTrack } from "@/lib/songLookup";
import { isPlaceholderArtist, parseRecordingLink } from "@singjam/core";

export async function GET(req: NextRequest) {
  const supabase = await supabaseServer();
  let user = (await supabase.auth.getUser()).data.user ?? null;
  if (!user) {
    const bearer = req.headers.get("Authorization")?.replace("Bearer ", "");
    if (bearer) user = (await supabaseFromBearer(bearer).auth.getUser()).data.user ?? null;
  }
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const title = req.nextUrl.searchParams.get("title")?.trim() ?? "";
  const artist = req.nextUrl.searchParams.get("artist")?.trim() ?? "";
  if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 });
  // A version the person pasted (YouTube or Spotify) is the match; nothing is searched for it.
  const link = parseRecordingLink(req.nextUrl.searchParams.get("link"));

  try {
    const found = link?.kind === "spotify" ? await spotifyTrack(link.trackId) : await findOnSpotify(title, artist);
    // A track credited to "Traditional" has no performer to keep, so it's no match.
    const spotify = found && !isPlaceholderArtist(found.artist) ? found : null;
    const typedArtist = isPlaceholderArtist(artist) ? "" : artist;
    // Our own spelling wins, so the song joins the artist we already have.
    const known = await findKnownArtist(admin(), spotify?.artist ?? typedArtist);
    const canonical = { title: spotify?.title ?? title, artist: known?.name ?? spotify?.artist ?? typedArtist };
    // A YouTube search costs 1% of the daily quota, so it runs only when nothing
    // else found the song; the hourly backfill finds the official video later.
    const searchYouTube = !spotify && !link;
    const [youtube, existing] = await Promise.all([
      link?.kind === "youtube"
        ? { youtube_id: link.id, youtube_official: false }
        // With no artist (a traditional song or hymn) the preview is searched by title alone.
        : searchYouTube ? findOnYouTube(canonical.title, canonical.artist) : null,
      findExistingSong(admin(), [canonical.title, title], canonical.artist || null),
    ]);
    const text = existing ? await findTextTunes(admin(), existing.id).catch(() => null) : null;
    return NextResponse.json({
      title: canonical.title,
      artist: canonical.artist || null,
      artist_known: !canonical.artist || !!(spotify || known),
      spotify_url: spotify?.spotify_url ?? null,
      release_year: spotify?.release_year ?? null,
      youtube_id: youtube?.youtube_id ?? null,
      youtube_official: youtube?.youtube_official ?? false,
      existing,
      text,
    });
  } catch {
    return NextResponse.json({ title, artist: artist || null, spotify_url: null, release_year: null, youtube_id: null, youtube_official: false, existing: null, text: null });
  }
}
