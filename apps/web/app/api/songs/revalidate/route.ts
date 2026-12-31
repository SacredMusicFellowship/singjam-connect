import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { refreshCatalogue, refreshSongPages } from "@/lib/refreshCatalogue";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Catalogue pages stay cached until their content changes. This refreshes the pages for every
// change logged since the last run (lib/refreshCatalogue.ts). Editors call it after a save, admins
// from "Refresh catalogue", and the hourly job with the server's own secret.
//   { everything: true }  the whole catalogue, whatever the log says (admins)
//   { songIds: [...] }    only these songs' pages, leaving the log for the hourly job (the server)
export async function POST(req: Request) {
  const secret = process.env.ENRICH_SECRET;
  const fromServer = !!secret && req.headers.get("x-enrich-secret") === secret;
  const { everything, songIds } = (await req.json().catch(() => null)) ?? {};

  if (!fromServer) {
    const auth = await requireRole(...(everything === true ? ["admin"] : ["admin", "song_editor"]));
    if (!auth.ok) return auth.response;
  }

  try {
    if (fromServer && Array.isArray(songIds)) {
      await refreshSongPages(supabaseAdmin(), songIds);
      return NextResponse.json({ ok: true, songs: songIds.length });
    }
    return NextResponse.json({ ok: true, ...(await refreshCatalogue(supabaseAdmin(), { everything: everything === true })) });
  } catch (e) {
    console.error("[refresh-catalogue] failed:", e);
    return NextResponse.json({ error: "Couldn't refresh the catalogue pages." }, { status: 500 });
  }
}
