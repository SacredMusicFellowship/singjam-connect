import { cache } from "react";
import { getServerSupabase } from "@/lib/supabase/cached";
import { resolveSongId } from "@/lib/resolveSongId";
import { fetchAllRows, isUuid, type SourceRef } from "@singjam/core";
import { notFound, redirect } from "next/navigation";
import SongEditor from "./SongEditor";

export const getSong = cache(async (id: string) => {
  const supabase = await getServerSupabase();
  const songId = await resolveSongId(supabase, id);
  if (!songId) return null;
  const { data } = await supabase
    .from("songs")
    .select(`
      *,
      byline,
      byline_origin,
      song_tags(context, tags(id, name, type)),
      song_composers(person_id),
      song_lyricists(person_id, part),
      song_recording_artists(artist_id, year, position, youtube_url, spotify_url),
      song_alternate_titles(id, title),
      song_productions(production_id),
      song_sources(corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation, prayer_id, prayers(name, slug))
    `)
    .eq("id", songId)
    .single();
  return data;
});

// Rendered by /admin/songs/[id] and /song-editor/songs/[id]; song editors get
// everything except deleting songs. New songs are added through the same form
// everyone uses, so the old /new address goes back to the songs list.
export default async function SongEditorPage({ id, basePath, isAdmin }: { id: string; basePath: string; isAdmin: boolean }) {
  if (id === "new") redirect(basePath);
  const supabase = await getServerSupabase();

  const [song, tags, people, artists, productions, texts, tunes] =
    await Promise.all([
      getSong(id),
      fetchAllRows<{ id: string; name: string; type: string; is_top_level: boolean }>((from, to) =>
        supabase.from("tags").select("id, name, type, is_top_level").order("name").order("id").range(from, to)
      ),
      // A failed read has to stop the page: saving with these lists empty would clear the song's artist.
      fetchAllRows<{ id: string; name: string }>((from, to) => supabase.from("people").select("id, name").order("name").order("id").range(from, to)),
      fetchAllRows<{ id: string; name: string }>((from, to) => supabase.from("artists").select("id, name").order("name").order("id").range(from, to)),
      fetchAllRows<{ id: string; name: string; year: number | null }>((from, to) => supabase.from("productions").select("id, name, year").order("name").order("year").order("id").range(from, to)),
      fetchAllRows<{ id: string; title: string; slug: string; text_sources: SourceRef[] }>((from, to) => supabase.from("texts").select("id, title, slug, text_sources(corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation, prayer_id, prayers(name, slug))").order("title").order("id").range(from, to) as any),
      fetchAllRows<{ id: string; slug: string; tune_label: string }>((from, to) => supabase.from("tunes").select("id, slug, tune_label").order("id").range(from, to)),
    ]);

  if (!song) notFound();
  const ofType = (type: string) => tags.filter((t) => t.type === type);
  if (song.slug && song.slug !== id && !isUuid(id)) redirect(`${basePath}/${song.slug}`);

  return (
    <SongEditor
      song={song}
      allGenres={ofType("genre")}
      allThemes={ofType("theme")}
      allCultures={ofType("culture")}
      allLanguages={ofType("language")}
      allForms={ofType("form")}
      allOccasions={ofType("occasion")}
      allCommunities={ofType("community")}
      allModes={ofType("mode").filter((t) => !t.is_top_level)}
      allRhythms={ofType("rhythm").filter((t) => !t.is_top_level)}
      allTexts={texts}
      allTunes={tunes.sort((a, b) => a.tune_label.localeCompare(b.tune_label))}
      allPeople={people}
      allArtists={artists}
      allProductions={productions}
      basePath={basePath}
      isAdmin={isAdmin}
    />
  );
}
