import Link from "next/link";
import { BROWSE_INDEX, loadBrowseIndex, type BrowseIndexKind } from "@singjam/core";
import { CATALOGUE_LISTS_TAG, supabaseCatalogueAdmin } from "@/lib/supabase/catalogue";
import EditCatalogLink from "@/components/browse/EditCatalogLink";

const letterOf = (label: string) => {
  const c = label.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/^the\s+/i, "").charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
};

// Every songwriter, recording artist, text or tune with songs, A–Z by first letter.
// service_role, not the anon-facing client: a single cached route
// over fully public catalogue data, not the many-concurrent-cold-render case
// ENG-280's anon statement_timeout protects against (see ENG-280's follow-up
// fix on the sitemap, which hit the same build-time timeout).
export default async function IndexPage({ kind }: { kind: BrowseIndexKind }) {
  const { title, about } = BROWSE_INDEX[kind];
  const chips = await loadBrowseIndex(supabaseCatalogueAdmin(CATALOGUE_LISTS_TAG), kind);
  const groups = new Map<string, typeof chips>();
  for (const c of chips) groups.set(letterOf(c.label), [...(groups.get(letterOf(c.label)) ?? []), c]);
  const letters = [...groups.keys()].sort((a, b) => (a === "#" ? 1 : b === "#" ? -1 : a < b ? -1 : 1));
  return (
    <div className="space-y-6 pb-16">
      <div className="space-y-1">
        <Link prefetch={false} href="/browse" className="text-xs font-medium uppercase tracking-wide text-amber-700 hover:underline">Browse</Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          {(kind === "text" || kind === "tune") && <EditCatalogLink href={`/song-editor/${kind}s`} />}
        </div>
        {about && <p className="text-sm text-slate-500">{about}</p>}
        <p className="text-sm text-slate-500">{chips.length} with songs on SingJam. Numbers are songs.</p>
      </div>
      <nav aria-label="Jump to letter" className="flex flex-wrap gap-1">
        {letters.map((l) => (
          <a key={l} href={`#letter-${l}`} className="rounded px-2 py-0.5 text-sm font-medium text-amber-700 hover:bg-amber-50">{l}</a>
        ))}
      </nav>
      {letters.map((l) => (
        <section key={l} id={`letter-${l}`} className="scroll-mt-20 space-y-1.5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{l}</h2>
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {groups.get(l)!.map((c) => (
              <li key={c.href}>
                <Link prefetch={false} href={c.href} className="text-sm text-slate-700 hover:text-amber-700 hover:underline">
                  {c.label} <span className="tabular-nums text-slate-400">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
