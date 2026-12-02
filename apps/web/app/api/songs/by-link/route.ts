import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin as admin } from "@/lib/supabase/admin";
import { songWithRecording, spotifyTrack, youtubeVideo } from "@/lib/songLookup";
import { parseRecordingLink, videoTitleArtist } from "@singjam/core";

// A YouTube or Spotify link pasted into song search: the song that already
// links it, and the title and artist it names, for the search and the add form.
// Both lookups are free (Spotify's track API, YouTube's oEmbed), so no sign-in.
export async function GET(req: NextRequest) {
  const link = parseRecordingLink(req.nextUrl.searchParams.get("link"));
  if (!link) return NextResponse.json({ error: "Not a YouTube or Spotify link" }, { status: 400 });
  try {
    const [song, named] = await Promise.all([
      songWithRecording(admin(), link),
      link.kind === "spotify"
        ? spotifyTrack(link.trackId).then((t) => (t ? { title: t.title, artist: t.artist } : null))
        : youtubeVideo(link.id).then((v) => (v ? videoTitleArtist(v.title, v.channel) : null)),
    ]);
    return NextResponse.json({
      song,
      title: song?.title ?? named?.title ?? null,
      artist: song ? song.display_artist : named?.artist || null,
      link: link.url,
    });
  } catch {
    return NextResponse.json({ song: null, title: null, artist: null, link: link.url });
  }
}
