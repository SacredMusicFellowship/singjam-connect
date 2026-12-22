"use client";

import { sortBrowseHub, type BrowseHub, type BrowseHubOrder } from "@singjam/core";
import ChipSection from "@/components/browse/ChipSection";
import OrderToggle, { COUNT_OR_AZ } from "@/components/OrderToggle";
import { useUrlParam } from "@/hooks/useUrlParam";

export default function BrowseHubSections({ hub: loaded }: { hub: BrowseHub }) {
  const [param, setParam] = useUrlParam("order");
  const order: BrowseHubOrder = param === "az" ? "az" : "count";
  const hub = sortBrowseHub(loaded, order);
  return (
    <>
      <OrderToggle value={order} onChange={(o) => setParam(o === "az" ? "az" : null)} options={COUNT_OR_AZ} />
      {hub.sections.slice(0, 1).map((s) => <ChipSection key={s.type} title={s.title} chips={s.chips} all={s.all} />)}
      {hub.traditional.length > 0 && (
        <ChipSection title="Traditional songs" chips={hub.traditional} more={{ href: "/people/traditional", label: "All traditional songs" }} />
      )}
      {hub.sections.slice(1).map((s) => <ChipSection key={s.type} title={s.title} chips={s.chips} all={s.all} />)}
      {hub.scripture.length > 0 && <ChipSection title="Scripture" chips={hub.scripture} more={{ href: "/scripture", label: "See books and chapters" }} />}
      {hub.prayers.length > 0 && <ChipSection title="Prayers" chips={hub.prayers} more={{ href: "/prayers", label: "See every prayer" }} />}
      {hub.textTotal > 0 && (
        <ChipSection title="Texts" chips={hub.texts} more={{ href: "/texts", label: `See all ${hub.textTotal} texts` }} />
      )}
      {hub.tuneTotal > 0 && (
        <ChipSection title="Tunes" chips={hub.tunes} more={{ href: "/tunes", label: `See all ${hub.tuneTotal} tunes` }} />
      )}
      {hub.bookTotal > 0 && (
        <ChipSection title="Songbooks" chips={hub.books} more={{ href: "/books", label: `See all ${hub.bookTotal} songbooks` }} />
      )}
      {hub.shows.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stage &amp; screen</h2>
          {hub.shows.map((g) => <ChipSection key={g.medium} sub title={g.label} chips={g.chips} />)}
        </section>
      )}
      {hub.writers.length > 0 && (
        <ChipSection title="Songwriters" chips={hub.writers} more={{ href: "/people", label: `See all ${hub.writerTotal} songwriters` }} />
      )}
      {hub.artists.length > 0 && (
        <ChipSection title="Recording artists" chips={hub.artists} more={{ href: "/artists", label: `See all ${hub.artistTotal} recording artists` }} />
      )}
    </>
  );
}
