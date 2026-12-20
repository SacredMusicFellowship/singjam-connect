import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveSongReports, SongReportError } from "@/lib/songReports";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole("admin", "song_editor");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const { outcome, reply } = await req.json().catch(() => ({}));
  if (outcome !== "fixed" && outcome !== "dismissed") return NextResponse.json({ error: "Unknown outcome" }, { status: 400 });
  try {
    await resolveSongReports(supabaseAdmin(), id, auth.user.id, outcome, typeof reply === "string" ? reply : undefined);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof SongReportError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
