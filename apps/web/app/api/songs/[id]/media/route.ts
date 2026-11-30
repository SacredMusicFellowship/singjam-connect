import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";

// Song editors and admins set a song's YouTube/Spotify links here. Chord charts
// go through /api/songs/[id]/charts, where anyone can add one and others review it.
// Links belong to the song's first recording, as in the song editor. A song with
// no recording keeps its YouTube link on the song; Spotify needs a recording.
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
      .update(updates)
      .eq("song_id", songId)
      .eq("artist_id", recording.artist_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, target: "recording" });
  }

  if ("spotify_url" in updates) {
    return NextResponse.json(
      { error: "Add a recording to this song in the song editor first — Spotify links belong to a recording." },
      { status: 409 }
    );
  }

  const { error } = await admin.from("songs").update(updates).eq("id", songId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, target: "song" });
}
