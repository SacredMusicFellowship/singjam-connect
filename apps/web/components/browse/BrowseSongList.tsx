"use client";

import { useMemo, useState } from "react";
import { groupWordsOnlyTexts, keepSettingsTogether, songSortOptions, type SongSortBy } from "@singjam/core";
import type { BrowseSongRow } from "@/lib/browse";
import { useSongFilters, type SortBy } from "@/hooks/useSongFilters";
import { useTagHierarchy } from "@/hooks/useTagHierarchy";
import { ActiveFilterChips, FilterPanel } from "@/components/FilterPanel";
import { SortDropdown } from "@/components/SortDropdown";
import SongCard from "@/components/SongCard";
import TextGroupCard from "@/components/browse/TextGroupCard";
import { useSongCardActions } from "@/hooks/useSongCardActions";
import FiltersButton from "@/components/FiltersButton";
import HideMySongsToggle from "@/components/HideMySongsToggle";
import { useUrlParam } from "@/hooks/useUrlParam";


// A list this short is easy to scan by eye, so a search box would just be
// clutter; past this many songs (a big hymnal, a popular genre) it earns its
// place.
const SEARCH_THRESHOLD = 15;

function songSearchText(s: BrowseSongRow): string {
  return [s.title, s.byline, s.display_artist, s.card_identity?.first_line, ...s.composers]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

// A browse page's songs with the Song Library's filters, scoped to this page
// (each row carries its own filter fields).
// `settings` (a text's page): each card leads with its melody, and the sort and
// filters only show once there are enough settings to need them.
// A book page passes `initialSort="book_order"` and `sortOptions` with that
// value included, so it defaults to the book's own printed order while still
// offering the same sort/filter/hide-mine controls as every other browse page.
export default function BrowseSongList({ songs, roles, wordsOnly, settings = false, initialSort = "popularity", sortOptions }: {
  songs: BrowseSongRow[];
  roles: Record<string, string>;
  wordsOnly?: string[];
  settings?: boolean;
  initialSort?: SortBy;
  sortOptions?: SongSortBy[];
}) {
  const hierarchy = useTagHierarchy();
  const filters = useSongFilters(songs, initialSort, hierarchy);
  const { matchesFilters, activeFilterCount, sortBy, setSortBy } = filters;
  const [panel, setPanel] = useUrlParam("filters");
  const filtersOpen = panel === "open";
  const actions = useSongCardActions();
  const { currentUser, repertoire } = actions;
  // Hides every song you know, including one you add while it's ticked.
  const [mine, setMine] = useUrlParam("mine");
  const hideMine = mine === "hide";
  const dropdownOptions = useMemo(() => sortOptions && songSortOptions(sortOptions), [sortOptions]);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const showSearch = songs.length >= SEARCH_THRESHOLD;

  const shown = useMemo(() => {
    const list = activeFilterCount === 0 && !hideMine && !q ? songs
      : songs.filter((s) => !(hideMine && repertoire.has(s.song_id)) && matchesFilters(s) && (!q || songSearchText(s).includes(q)));
    const sorted = sortBy === "title_asc" ? [...list].sort((a, b) => a.title.localeCompare(b.title))
      : sortBy === "title_desc" ? [...list].sort((a, b) => b.title.localeCompare(a.title))
      : sortBy === "popularity" ? [...list].sort((a, b) => b.popularity - a.popularity)
      // "book_order" (or any other caller-defined initial sort): keep the order given.
      : list;
    return keepSettingsTogether(sorted, (s) => s.card_identity?.text_slug);
  }, [songs, activeFilterCount, matchesFilters, sortBy, hideMine, repertoire, q]);
  const items = useMemo(() => groupWordsOnlyTexts(shown, wordsOnly && new Set(wordsOnly)), [shown, wordsOnly]);

  return (
    <section className="space-y-2">
      {showSearch && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search these songs by title or artist…"
          aria-label="Search these songs"
          className="w-full rounded-xl border border-zinc-300 px-3 py-1.5 text-sm focus:border-amber-400 focus:outline-none"
        />
      )}
      {(!settings || songs.length > 6) && <div className="flex flex-wrap items-center gap-2 px-1">
        <SortDropdown value={sortBy} onChange={setSortBy} options={dropdownOptions} align="left" />
        {songs.length > 1 && (
          <FiltersButton count={activeFilterCount} onClick={() => setPanel(filtersOpen ? null : "open")} />
        )}
        {currentUser && repertoire.size > 0 && (
          <HideMySongsToggle checked={hideMine} onChange={(on) => setMine(on ? "hide" : null)} />
        )}
        {(activeFilterCount > 0 || hideMine || q) && <span className="text-xs text-zinc-500">{shown.length} of {songs.length}</span>}
      </div>}
      <ActiveFilterChips filters={filters} />
      {filtersOpen && <FilterPanel filters={filters} hierarchy={hierarchy} />}

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-8 text-center text-sm text-zinc-500">{q ? `No songs here match “${query.trim()}”.` : hideMine && activeFilterCount === 0 ? "You know every song here." : "No songs here match these filters."}</div>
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
