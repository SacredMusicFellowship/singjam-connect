import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

// The whole guide as assistants would read it once this draft is saved.
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { slug } = await params;

  const input = await req.json().catch(() => null);
  if (typeof input?.body !== "string" || !input.body.trim()) {
    return NextResponse.json({ error: "There's nothing to preview." }, { status: 400 });
  }
  const note = typeof input.note === "string" && input.note.trim() ? input.note.trim() : "(Your note)";

  const { data, error } = await supabaseAdmin().rpc("render_assistant_guide", { p_slug: slug, p_body: input.body.trim(), p_draft_note: note });
  if (error) return NextResponse.json({ error: "The preview couldn't be made." }, { status: 500 });
  if (data === null) return NextResponse.json({ error: "There's no guide called that." }, { status: 404 });
  return NextResponse.json({ text: data });
}
