import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requestUser } from "@/lib/requestUser";
import { reportSong, SongReportError } from "@/lib/songReports";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requestUser(req);
  if (!user) return NextResponse.json({ error: "Sign in to report a problem." }, { status: 401 });
  const { id } = await params;
  const { areas, note, sourceUrl } = await req.json().catch(() => ({}));
  try {
    await reportSong(supabaseAdmin(), id, { areas: Array.isArray(areas) ? areas : [], note: String(note ?? ""), sourceUrl: String(sourceUrl ?? "") }, user.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof SongReportError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
