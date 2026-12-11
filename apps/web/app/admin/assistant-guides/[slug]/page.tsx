import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import AssistantGuideEditor, { type GuideVersion } from "./AssistantGuideEditor";
import { guideTitle } from "../guideText";

export const metadata: Metadata = { title: "Edit assistant guide" };

export default async function AssistantGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await supabaseServer();
  const [{ data: guide, error }, { data: versions, error: versionsError }] = await Promise.all([
    supabase.from("assistant_guides").select("body, version").eq("slug", slug).maybeSingle(),
    supabase
      .from("assistant_guide_versions")
      .select("version, note, saved_at, body, profiles(username)")
      .eq("slug", slug)
      .order("version", { ascending: false }),
  ]);
  if (error || versionsError) throw error ?? versionsError;
  if (!guide) notFound();

  const history: GuideVersion[] = (versions ?? []).map((v: any) => ({
    version: v.version,
    note: v.note,
    savedAt: v.saved_at,
    savedBy: v.profiles?.username ?? null,
    kept: v.body !== null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/assistant-guides" className="text-sm text-slate-500 hover:text-slate-900">
          ← Assistant guides
        </Link>
        <h1 className="mt-2 text-xl font-semibold">{guideTitle(guide.body) ?? slug}</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          Edit the rules here. The version line, the reference (tags, allowed values, function keys) and the list of changes are added from the database each time the guide is read.
        </p>
      </div>
      <AssistantGuideEditor slug={slug} body={guide.body} version={guide.version} history={history} />
    </div>
  );
}
