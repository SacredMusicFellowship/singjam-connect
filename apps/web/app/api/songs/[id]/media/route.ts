import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { findKnownArtist } from "@/lib/songLookup";

// Song editors and admins set a song's YouTube/Spotify links here. Chord charts
// go through /api/songs/[id]/charts, where anyone can add one and others review it.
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
  const performer = typeof body.performer === "string" ? body.performer.trim() : "";
  if (!performer) return NextResponse.json({ error: "Enter the performer first." }, { status: 400 });

  let artist = await findKnownArtist(admin, performer);
  if (!artist) {
    const { data, error } = await admin.from("artists").upsert({ name: performer }, { onConflict: "name" }).select("id, name").single();
    if (error || !data) return NextResponse.json({ error: error?.message ?? "Could not save the performer." }, { status: 500 });
    artist = data;
  }
  const { data: recordings, error: lookupError } = await admin
    .from("song_recording_artists")
    .select("artist_id, position")
    .eq("song_id", songId);
  if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 500 });
  const versions = recordings ?? [];
  const existing = versions.find(({ artist_id }) => artist_id === artist.id);
  if (!existing && versions.length >= 4) {
    return NextResponse.json({ error: "This song already has four recording versions." }, { status: 409 });
  }
  const media = { ...updates, ...("youtube_url" in updates ? { youtube_ok: !!updates.youtube_url } : {}) };
  const position = existing?.position ?? Math.max(-1, ...versions.map((version) => version.position ?? -1)) + 1;
  const { error } = existing
    ? await admin.from("song_recording_artists").update(media).eq("song_id", songId).eq("artist_id", artist.id)
    : await admin.from("song_recording_artists").insert({
      ...media,
      song_id: songId,
      artist_id: artist.id,
      position,
    });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, target: "recording", position });
}
