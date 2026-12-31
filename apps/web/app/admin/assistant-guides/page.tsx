import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { guideTitle, formatGuideDate } from "./guideText";

export const metadata: Metadata = { title: "Assistant guides" };

export default async function AssistantGuidesPage() {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("assistant_guides").select("slug, body, version, updated_at").order("slug");
  if (error) throw error;

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Assistant guides</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          The rules chatbots follow when they work on SingJam through Supabase. They read them with{" "}
          <code className="text-xs">select public.assistant_guide(&apos;slug&apos;)</code>.
        </p>
      </div>
      <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {(data ?? []).map((g) => (
          <Link prefetch={false} key={g.slug} href={`/admin/assistant-guides/${g.slug}`} className="block px-5 py-4 hover:bg-zinc-50">
            <p className="text-sm font-medium text-zinc-900">{guideTitle(g.body) ?? g.slug}</p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {g.slug} · Version {g.version} · {formatGuideDate(g.updated_at)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
