import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

// One earlier version's rules, to load back into the editor.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; version: string }> }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { slug, version } = await params;
  if (!/^\d+$/.test(version)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const { data, error } = await supabaseAdmin()
    .from("assistant_guide_versions")
    .select("body")
    .eq("slug", slug)
    .eq("version", Number(version))
    .maybeSingle();
  if (error) return NextResponse.json({ error: "The version couldn't be loaded." }, { status: 500 });
  if (!data?.body) return NextResponse.json({ error: "That version wasn't kept." }, { status: 404 });
  return NextResponse.json({ body: data.body });
}
