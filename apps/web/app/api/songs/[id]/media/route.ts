import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { refreshSongPages } from "@/lib/refreshCatalogue";
import { findOrCreateArtist, spotifyTrack } from "@/lib/songLookup";
import { youtubePerformer, type VideoPerformer } from "@/lib/youtubePerformer";
import { isPlaceholderArtist, parseRecordingLink, UNKNOWN_RECORDING_ARTIST } from "@singjam/core";

// Song editors and admins set a song's YouTube/Spotify links here. Chord charts
// go through /api/songs/[id]/charts, where anyone can add one to a song without.
// Links go on the song's first version, as in the song editor. A song with no
// version gets one for whoever performs the link: the Spotify track's artist,
// or the YouTube channel or title's performer. When a video's performer can't
// be told, the editor is asked (`needs_performer`, with the uploader's name to
// start from) and sends `performer` back; left blank, it's "Unknown recording artist".
const ALLOWED_FIELDS = ["youtube_url", "spotify_url"] as const;
type AllowedField = (typeof ALLOWED_FIELDS)[number];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: songId } = await params;
  const auth = await requireRole("admin", "song_editor");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const updates: Partial<Record<AllowedField, string | null>> = {};

  for (const field of ALLOWED_FIELDS) {
    if (field in body) {
      const val = body[field];
      updates[field] = typeof val === "string" && val.trim() ? val.trim() : null;
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
  }
  const media = { ...updates, ...("youtube_url" in updates ? { youtube_ok: !!updates.youtube_url } : {}) };

  const admin = supabaseAdmin();
  const { data: recording, error: lookupError } = await admin
    .from("song_recording_artists")
    .select("artist_id")
    .eq("song_id", songId)
    .order("position", { ascending: true, nullsFirst: false })
    .order("artist_id")
    .limit(1)
    .maybeSingle();
  if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 500 });

  if (recording) {
    const { error } = await admin
      .from("song_recording_artists")
      .update(media)
      .eq("song_id", songId)
      .eq("artist_id", recording.artist_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await refreshSongPages(admin, [songId]).catch(() => {});
    return NextResponse.json({ success: true, target: "recording" });
  }

  const named = typeof body.performer === "string" ? body.performer.trim() || UNKNOWN_RECORDING_ARTIST : null;
  const found = named ? { artist: named, channel: null } : await linkPerformer(admin, songId, updates);
  const performer = found.artist;
  if (!performer && updates.youtube_url) {
    return NextResponse.json(
      { error: "Who sings this video?", needs_performer: true, channel: found.channel },
      { status: 409 }
    );
  }
  if (!performer) {
    return NextResponse.json(
      { error: "Add a recording to this song in the song editor first — we couldn't tell who performs this link." },
      { status: 409 }
    );
  }
  const artistId = await findOrCreateArtist(admin, performer);
  if (!artistId) return NextResponse.json({ error: "Could not save the performer." }, { status: 500 });
  const { error } = await admin
    .from("song_recording_artists")
    .insert({ ...media, song_id: songId, artist_id: artistId, position: 0 });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await refreshSongPages(admin, [songId]).catch(() => {});
  return NextResponse.json({ success: true, target: "recording" });
}

async function linkPerformer(
  admin: ReturnType<typeof supabaseAdmin>,
  songId: string,
  updates: Partial<Record<AllowedField, string | null>>
): Promise<VideoPerformer> {
  const none = { artist: null, channel: null };
  const spotify = parseRecordingLink(updates.spotify_url ?? "");
  if (spotify?.kind === "spotify") {
    const track = await spotifyTrack(spotify.trackId).catch(() => null);
    if (track?.artist && !isPlaceholderArtist(track.artist)) return { artist: track.artist, channel: null };
  }
  if (!updates.youtube_url) return none;

  const { data: song } = await admin
    .from("songs")
    .select("title, display_artist, song_composers(people(name)), song_lyricists(people(name))")
    .eq("id", songId)
    .maybeSingle();
  if (!song) return none;
  const writers = [...((song as any).song_composers ?? []), ...((song as any).song_lyricists ?? [])]
    .map((w: any) => w.people?.name)
    .filter((name: unknown): name is string => typeof name === "string");
  const candidates = song.display_artist && !isPlaceholderArtist(song.display_artist) ? [song.display_artist] : [];
  return youtubePerformer(admin, updates.youtube_url, song.title, candidates, writers).catch(() => none);
}
