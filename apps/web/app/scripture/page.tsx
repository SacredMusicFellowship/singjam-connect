import Link from "next/link";
import { loadScriptureIndex } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";

export const revalidate = 3600;

export const metadata = { title: "Scripture", description: "Every book and chapter of the Bible that SingJam's songs set.", alternates: { canonical: "/scripture" } };

export default async function ScriptureIndex() {
  const groups = await loadScriptureIndex(supabaseAnon());
  return (
    <div className="space-y-6 pb-16">
      <div className="space-y-1">
        <Link href="/browse" className="text-xs font-medium uppercase tracking-wide text-amber-700 hover:underline">Browse</Link>
        <h1 className="text-2xl font-semibold text-slate-900">Scripture</h1>
        <p className="text-sm text-slate-500">Books and chapters whose words songs on SingJam set or draw on. Grey numbers are songs.</p>
      </div>
      {groups.map((g) => (
        <section key={g.title} className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g.title}</h2>
          <ul className="space-y-3">
            {g.books.map(({ chip, chapters }) => (
              <li key={chip.href} className="space-y-1.5">
                <Link href={chip.href} className="text-sm font-medium text-slate-900 hover:text-amber-700 hover:underline">
                  {chip.label} <span className="font-normal tabular-nums text-slate-500">{chip.count}</span>
                </Link>
                {chapters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {chapters.map((c) => (
                      <Link key={c.href} href={c.href} aria-label={`${chip.label}, chapter ${c.label}`} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm tabular-nums text-slate-700 hover:border-amber-300 hover:text-amber-700">
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
