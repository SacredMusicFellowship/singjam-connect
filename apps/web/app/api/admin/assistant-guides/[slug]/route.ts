import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Params = { params: Promise<{ slug: string }> };

// Saves a new version of a guide's rules. The database numbers it and keeps the
// old one (migration 286). `version` is the one the editor started from, so a
// save never overwrites someone else's newer version.
export async function PUT(req: Request, { params }: Params) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { slug } = await params;

  const input = await req.json().catch(() => null);
  const body = typeof input?.body === "string" ? input.body.trim() : "";
  const note = typeof input?.note === "string" ? input.note.trim() : "";
  const version = input?.version;
  if (!body || !note || !Number.isInteger(version)) {
    return NextResponse.json({ error: "The guide, a note saying what changed and the version you started from are all needed." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: current, error: readError } = await db.from("assistant_guides").select("body, version").eq("slug", slug).maybeSingle();
  if (readError) return NextResponse.json({ error: "The guide couldn't be loaded." }, { status: 500 });
  if (!current) return NextResponse.json({ error: "There's no guide called that." }, { status: 404 });
  if (current.version !== version) {
    return NextResponse.json({ error: `Someone saved version ${current.version} since you opened this page.` }, { status: 409 });
  }
  if (current.body.trim() === body) return NextResponse.json({ error: "Nothing has changed." }, { status: 400 });

  const { data: saved, error } = await db
    .from("assistant_guides")
    .update({ body, note, updated_by: auth.user.id })
    .eq("slug", slug)
    .eq("version", version)
    .select("version")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "The guide couldn't be saved." }, { status: 500 });
  if (!saved) return NextResponse.json({ error: "Someone saved a newer version since you opened this page." }, { status: 409 });
  return NextResponse.json({ version: saved.version });
}
