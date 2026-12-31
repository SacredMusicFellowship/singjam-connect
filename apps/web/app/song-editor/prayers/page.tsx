import Link from "next/link";
import { loadPrayers, prayerTree, TRADITION_LABEL } from "@singjam/core";
import { getServerSupabase } from "@/lib/supabase/cached";
import { NewPrayer } from "@/components/catalog/PrayerEditor";

// Prayers and parts of services (migration 297), each under its group, that
// liturgy sources on songs and texts point at.
export default async function PrayersPage() {
  const supabase = await getServerSupabase();
  const prayers = await loadPrayers(supabase);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Prayers</h1>
        <p className="text-sm text-slate-500">Prayers, canticles and parts of services. A liturgy source on a song or text names one, and its page lists those songs.</p>
      </div>
      <NewPrayer prayers={prayers} />
      {(Object.keys(TRADITION_LABEL) as (keyof typeof TRADITION_LABEL)[]).map((tradition) => (
        <section key={tradition} className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{TRADITION_LABEL[tradition]}</h2>
          <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white">
            {prayerTree(prayers, tradition).map(({ prayer, depth }) => (
              <li key={prayer.id}>
                <Link prefetch={false} href={`/song-editor/prayers/${prayer.slug}`} className="block px-4 py-2.5 hover:bg-amber-50/40">
                  <span className={depth ? "text-zinc-700" : "font-medium text-zinc-900"}>
                    {depth > 0 && <span aria-hidden className="text-zinc-300">{"– ".repeat(depth)}</span>}
                    {prayer.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
