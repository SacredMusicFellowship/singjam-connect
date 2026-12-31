import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { count, error } = await supabaseAdmin()
    .from("user_songs")
    .select("song_id", { count: "exact", head: true })
    .eq("song_id", id);
  // Not a 0, which the song page would show as "be the first to add it".
  if (error) return NextResponse.json({ error: "Couldn't count the jammers." }, { status: 500 });
  return NextResponse.json({ count: count ?? 0 });
}
