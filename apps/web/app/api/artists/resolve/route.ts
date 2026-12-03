import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { resolveArtist } from "@/lib/songLookup";
import { supabaseAdmin } from "@/lib/supabase/admin";

// How the song editor should store a recording artist it's adding by name:
// the artist we already have (typo or other case), else Spotify's spelling,
// else the name tidied. Nothing is created here; saving the song does that.
export async function POST(req: Request) {
  const auth = await requireRole("admin", "song_editor");
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  return NextResponse.json(await resolveArtist(supabaseAdmin(), name));
}
