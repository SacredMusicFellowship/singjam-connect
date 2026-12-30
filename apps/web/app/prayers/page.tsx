import Link from "next/link";
import EditCatalogLink from "@/components/browse/EditCatalogLink";
import { loadPrayerIndex } from "@singjam/core";
import { CATALOGUE_LISTS_TAG, supabaseCatalogueAdmin } from "@/lib/supabase/catalogue";

export const revalidate = 604800;

export const metadata = { title: "Prayers", description: "Prayers and parts of Jewish and Christian services that SingJam's songs sing.", alternates: { canonical: "/prayers" } };

// service_role, not the anon-facing client: a single cached route
// over fully public catalogue data, not the many-concurrent-cold-render case
// ENG-280's anon statement_timeout protects against (see ENG-280's follow-up
// fix on the sitemap, which hit the same build-time timeout).
export default async function PrayerIndex() {
  const traditions = await loadPrayerIndex(supabaseCatalogueAdmin(CATALOGUE_LISTS_TAG));
  return (
    <div className="space-y-6 pb-16">
      <div className="space-y-1">
        <Link prefetch={false} href="/browse" className="text-xs font-medium uppercase tracking-wide text-amber-700 hover:underline">Browse</Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">Prayers</h1>
          <EditCatalogLink href="/song-editor/prayers" />
        </div>
        <p className="text-sm text-slate-500">Prayers and parts of services whose words songs on SingJam sing, or follow. Grey numbers are songs.</p>
      </div>
      {traditions.map((t) => (
        <section key={t.title} className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.title}</h2>
          <ul className="space-y-3">
            {t.groups.map(({ chip, prayers }) => (
              <li key={chip.href} className="space-y-1.5">
                <Link prefetch={false} href={chip.href} className="text-sm font-medium text-slate-900 hover:text-amber-700 hover:underline">
                  {chip.label} <span className="font-normal tabular-nums text-slate-500">{chip.count}</span>
                </Link>
                {prayers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {prayers.map((p) => (
                      <Link prefetch={false} key={p.href} href={p.href} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 hover:border-amber-300 hover:text-amber-700">
                        {p.label} <span className="tabular-nums text-slate-500">{p.count}</span>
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
