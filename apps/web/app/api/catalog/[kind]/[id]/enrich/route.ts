import { NextResponse } from "next/server";
import type { CatalogKind } from "@singjam/core";
import { requireRole } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { triggerCatalogReview } from "@/lib/triggerSongEnrichment";

// "Suggest improvements" in the text, tune and prayer editors, as
// /api/songs/[id]/enrich is for songs: POST starts the review in the
// background, GET returns it once it's stored, DELETE drops it.
const KINDS: CatalogKind[] = ["text", "tune", "prayer"];

async function target(params: Promise<{ kind: string; id: string }>) {
  const auth = await requireRole("admin", "song_editor");
  if (!auth.ok) return { response: auth.response };
  const { kind, id } = await params;
  if (!KINDS.includes(kind as CatalogKind)) return { response: NextResponse.json({ error: "Unknown kind" }, { status: 404 }) };
  return { kind: kind as CatalogKind, id };
}

export async function POST(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const t = await target(params);
  if ("response" in t) return t.response;
  const requestedAt = new Date().toISOString();
  const { error } = await supabaseAdmin().from("catalog_enrichment_proposals")
    .upsert({ kind: t.kind, entity_id: t.id, proposal: { requested_at: requestedAt }, updated_at: requestedAt });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await triggerCatalogReview(t.kind, t.id, requestedAt);
  return NextResponse.json({ requestedAt });
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const t = await target(params);
  if ("response" in t) return t.response;
  const { data, error } = await supabaseAdmin().from("catalog_enrichment_proposals").select("proposal").eq("kind", t.kind).eq("entity_id", t.id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ proposal: data?.proposal ?? null });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const t = await target(params);
  if ("response" in t) return t.response;
  const { error } = await supabaseAdmin().from("catalog_enrichment_proposals").delete().eq("kind", t.kind).eq("entity_id", t.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
