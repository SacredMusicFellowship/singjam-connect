import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseFromBearer } from "@/lib/supabase/bearer";
import { supabaseAdmin as admin } from "@/lib/supabase/admin";
import { findExistingSong, findKnownArtist, findOnSpotify, findOnYouTube, findTextTunes, savedYouTube, spotifyTrack } from "@/lib/songLookup";
import { hintWriters, isPlaceholderArtist, parseRecordingLink } from "@singjam/core";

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
    const typedArtist = isPlaceholderArtist(artist) ? "" : artist;
    const writers = hintWriters({ writers: req.nextUrl.searchParams.get("writers") ?? "" }).slice(0, 2);
    let found = link?.kind === "spotify" ? await spotifyTrack(link.trackId) : typedArtist ? await findOnSpotify(title, typedArtist) : null;
    // With no artist typed, a writer's own recording (Debbie Friedman's, of her song) is the match.
    for (const writer of found || link || typedArtist ? [] : writers) {
      const mine = await findOnSpotify(title, writer);
      if (mine?.byName) { found = mine; break; }
    }
    // Failing that, a track found by its title alone is someone's cover: a preview, never the song's artist.
    const preview = found || link ? null : await findOnSpotify(title, "");
    // A track credited to "Traditional" has no performer to keep, so it's no match.
    const spotify = found && !isPlaceholderArtist(found.artist) ? found : null;
    // Our own spelling wins, so the song joins the artist we already have.
    const known = await findKnownArtist(admin(), spotify?.artist ?? typedArtist);
    const canonical = { title: spotify?.title ?? preview?.title ?? title, artist: known?.name ?? spotify?.artist ?? typedArtist };
    // The preview is YouTube whenever there is one: not everybody has a Spotify account.
    // A pasted Spotify track stays the preview. If the search fails (quota used up), Spotify is.
    const existing = await findExistingSong(admin(), [canonical.title, title], canonical.artist || null);
    const youtube =
      link?.kind === "youtube" ? { youtube_id: link.id, youtube_official: false }
      : link?.kind === "spotify" ? null
      : (existing && (await savedYouTube(admin(), existing.id))) ||
        // With no artist (a traditional song or hymn) the preview is searched by title alone.
        (await findOnYouTube(canonical.title, canonical.artist));
    const text = existing ? await findTextTunes(admin(), existing.id).catch(() => null) : null;
    return NextResponse.json({
      title: canonical.title,
      artist: canonical.artist || null,
      artist_known: !canonical.artist || !!(spotify || known),
      spotify_url: spotify?.spotify_url ?? preview?.spotify_url ?? null,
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
