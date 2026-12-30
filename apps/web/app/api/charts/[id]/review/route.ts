import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { refreshSongPages } from "@/lib/refreshCatalogue";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ChartError, reviewChart } from "@/lib/chordCharts";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole("admin", "song_editor");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const { action, url, reason } = await req.json().catch(() => ({}));
  if (!["approve", "replace"].includes(action)) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  try {
    const songId = await reviewChart(supabaseAdmin(), id, auth.user.id, action, url, typeof reason === "string" ? reason : undefined);
    await refreshSongPages(supabaseAdmin(), [songId]).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ChartError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
