"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { countActiveFilters, PAGE_SIZES, type SongSortBy } from "@singjam/core";
import { SortDropdown } from "@/components/SortDropdown";
import AddressWatcher from "@/components/AddressWatcher";
import SongCard from "@/components/SongCard";
import SongCardSkeleton from "@/components/SongCardSkeleton";
import TextGroupCard from "@/components/browse/TextGroupCard";
import FacetedBrowser from "@/components/FacetedBrowser/FacetedBrowser";
import HideMySongsToggle from "@/components/HideMySongsToggle";
import { useSongCardActions } from "@/hooks/useSongCardActions";
import { clearedFilters, lastPage, songItems, useSongList, type SongListSource } from "@/hooks/useSongList";
import { useSongListQuery } from "@/hooks/useSongListQuery";
import { useUrlParam } from "@/hooks/useUrlParam";
import { setYears, songFacetList, toggleSongFacet } from "@/lib/songFacetList";

// A browse page's songs in the search template, with the Song Library's filters.
// `settings` (a text's page): each card leads with its melody, and the sort and
// filters only show once there are enough settings to need them.
export default function BrowseSongList({ source, settings = false }: { source: SongListSource; settings?: boolean }) {
  const [query, update] = useSongListQuery();
  const [panel, setPanel] = useUrlParam("filters");
  const [added, setAdded] = useState(0);
  const onAdded = useCallback(() => setAdded((n) => n + 1), []);
  const actions = useSongCardActions({ onAdded });
  const { currentUser, repertoire } = actions;
  const list = useSongList(source, query, { known: repertoire, added });
  const facets = useMemo(() => songFacetList(list.facets, query.filters, source.hierarchy), [list.facets, query.filters, source.hierarchy]);

  const settled = !list.loading && !list.error;
  const page = lastPage(list.total, query);
  useEffect(() => {
    if (settled && page !== query.page) update((q) => ({ ...q, page }));
  }, [settled, page, query.page, update]);

  // A list with no tools shows everything, whatever the address says.
  const tools = !settings || source.total > 6;
  const songs = tools ? list.songs : source.songs;
  const items = useMemo(() => songItems(songs, list.wordsOnly), [songs, list.wordsOnly]);

  // Stays in view, since the song can be far down the list.
  const status = actions.status && (
    <p role="alert" className="sticky top-20 z-20 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">Couldn&apos;t save that. Please try again.</p>
  );
  const cards = (
    <div className="grid gap-2">
      {items.map((item) => {
        if ("text" in item) return <TextGroupCard key={`text:${item.text.slug}`} text={item.text} />;
        const r = item.song;
        return (
          <SongCard
            key={r.song_id}
            songId={r.song_id}
            title={r.title}
            slug={r.slug}
            displayArtist={r.display_artist}
            byline={r.byline}
            cardIdentity={r.card_identity}
            composers={r.composers}
            cultures={r.cultures ?? []}
            productions={r.productions}
            recordingArtists={r.recording_artists}
            productionCredits={r.production_credits}
            aka={null}
            genres={r.genres}
            forms={r.forms}
            occasions={r.occasions}
            communities={r.communities}
            languages={r.languages ?? []}
            context={list.roles[r.song_id] ?? null}
            popularity={r.popularity}
            youtubeId={r.youtube_id}
            spotifyTrackId={r.spotify_track_id}
            {...actions.cardProps}
          />
        );
      })}
    </div>
  );
  if (!tools) return <div className="space-y-3">{status}{cards}</div>;

  return (
    <>
      <AddressWatcher />
      <FacetedBrowser
        facets={source.total > 1 ? facets : []}
        column={source.facets !== null}
        page={page}
        size={query.size}
        total={list.total}
        unit={settings ? "setting" : "song"}
        loading={list.loading}
        error={list.error}
        emptyText={query.hideMine && countActiveFilters(query.filters) === 0 ? "You know every song here." : "No songs here match these filters."}
        toolbar={
          <>
            <SortDropdown value={query.sort} onChange={(sort: SongSortBy) => update((q) => ({ ...q, sort, page: 1 }))} />
            {currentUser && repertoire.size > 0 && (
              <HideMySongsToggle checked={query.hideMine} onChange={(hideMine) => update((q) => ({ ...q, hideMine, page: 1 }))} />
            )}
          </>
        }
        skeleton={<SongCardSkeleton count={PAGE_SIZES[0]} />}
        panelOpen={panel === "open"}
        onPanel={(open) => setPanel(open ? "open" : null)}
        onToggle={(key, value) => update((q) => ({ ...q, filters: toggleSongFacet(q.filters, key, value), page: 1 }))}
        onRange={(_key, from, to) => update((q) => ({ ...q, filters: setYears(q.filters, from, to), page: 1 }))}
        onClear={() => update(clearedFilters)}
        onPage={(to) => update((q) => ({ ...q, page: to }), "push")}
        onSize={(size) => update((q) => ({ ...q, size, page: 1 }))}
        onRetry={list.retry}
      >
        {status}
        {cards}
      </FacetedBrowser>
    </>
  );
}
