"use client";

import { useMemo } from "react";
import { groupWordsOnlyTexts, keepSettingsTogether } from "@singjam/core";
import type { BrowseSongRow } from "@/lib/browse";
import { useSongFilters } from "@/hooks/useSongFilters";
import { useTagHierarchy } from "@/hooks/useTagHierarchy";
import { ActiveFilterChips, FilterPanel } from "@/components/FilterPanel";
import { SortDropdown } from "@/components/SortDropdown";
import SongCard from "@/components/SongCard";
import TextGroupCard from "@/components/browse/TextGroupCard";
import { useSongCardActions } from "@/hooks/useSongCardActions";
import FiltersButton from "@/components/FiltersButton";
import HideMySongsToggle from "@/components/HideMySongsToggle";
import { useUrlParam } from "@/hooks/useUrlParam";


// A browse page's songs with the Song Library's filters, scoped to this page
// (each row carries its own filter fields).
// `settings` (a text's page): each card leads with its melody, and the sort and
// filters only show once there are enough settings to need them.
export default function BrowseSongList({ songs, roles, wordsOnly, settings = false }: {
  songs: BrowseSongRow[];
  roles: Record<string, string>;
  wordsOnly?: string[];
  settings?: boolean;
}) {
  const hierarchy = useTagHierarchy();
  const filters = useSongFilters(songs, "popularity", hierarchy);
  const { matchesFilters, activeFilterCount, sortBy, setSortBy } = filters;
  const [panel, setPanel] = useUrlParam("filters");
  const filtersOpen = panel === "open";
  const actions = useSongCardActions();
  const { currentUser, repertoire } = actions;
  // Hides every song you know, including one you add while it's ticked.
  const [mine, setMine] = useUrlParam("mine");
  const hideMine = mine === "hide";

  const shown = useMemo(() => {
    const list = activeFilterCount === 0 && !hideMine ? songs : songs.filter((s) => !(hideMine && repertoire.has(s.song_id)) && matchesFilters(s));
    const sorted = sortBy === "title_asc" ? [...list].sort((a, b) => a.title.localeCompare(b.title))
      : sortBy === "title_desc" ? [...list].sort((a, b) => b.title.localeCompare(a.title))
      : list;
    return keepSettingsTogether(sorted, (s) => s.card_identity?.text_slug);
  }, [songs, activeFilterCount, matchesFilters, sortBy, hideMine, repertoire]);
  const items = useMemo(() => groupWordsOnlyTexts(shown, wordsOnly && new Set(wordsOnly)), [shown, wordsOnly]);

  return (
    <section className="space-y-2">
      {(!settings || songs.length > 6) && <div className="flex flex-wrap items-center gap-2 px-1">
        <SortDropdown value={sortBy} onChange={setSortBy} align="left" />
        {songs.length > 1 && (
          <FiltersButton count={activeFilterCount} onClick={() => setPanel(filtersOpen ? null : "open")} />
        )}
        {currentUser && repertoire.size > 0 && (
          <HideMySongsToggle checked={hideMine} onChange={(on) => setMine(on ? "hide" : null)} />
        )}
        {(activeFilterCount > 0 || hideMine) && <span className="text-xs text-zinc-500">{shown.length} of {songs.length}</span>}
      </div>}
      <ActiveFilterChips filters={filters} />
      {filtersOpen && <FilterPanel filters={filters} hierarchy={hierarchy} />}

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-8 text-center text-sm text-zinc-500">{hideMine && activeFilterCount === 0 ? "You know every song here." : "No songs here match these filters."}</div>
      ) : (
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
              context={roles[r.song_id] ?? null}
              popularity={r.popularity}
              youtubeId={r.youtube_id}
              spotifyTrackId={r.spotify_track_id}
              {...actions.cardProps}
            />
            );
          })}
        </div>
      )}
    </section>
  );
}
