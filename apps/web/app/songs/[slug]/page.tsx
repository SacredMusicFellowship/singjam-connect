import type { Metadata } from "next";
import { cache } from "react";
import { enrichmentInProgress, songJsonLd, type SongMelodies } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveSongId } from "@/lib/resolveSongId";
import { SONG_SELECT } from "@/lib/songSelect";
import SongPageContent, { type InitialSong } from "@/components/SongPageContent";
import JsonLd from "@/components/JsonLd";
import { SITE_URL } from "@/lib/stripe";

export const revalidate = 3600;

// Pre-builds only the most recently touched songs — the ones a catalogue
// batch or a crawl burst hits first and hardest (ENG-282) — rather than the
// whole catalogue, so neither a deploy nor a local build-check ever fans out
// into thousands of cold renders at once. Every other song still renders (and
// then caches) on its first request, exactly as before.
const PREBUILT_SONGS = 300;

export async function generateStaticParams() {
  const db = supabaseAnon();
  const { data } = await db
    .from("songs")
    .select("slug")
    .not("slug", "is", null)
    .order("updated_at", { ascending: false })
    .limit(PREBUILT_SONGS);
  return (data ?? []).map((r) => ({ slug: r.slug as string }));
}

// The public part of the page, in the served HTML for crawlers that don't run
// JavaScript. A song still filling itself in is left to the browser, so an hour
// of cache never holds its half-finished state.
const loadSong = cache(async (slug: string): Promise<InitialSong | null> => {
  const supabase = supabaseAnon();
  const songId = await resolveSongId(supabase, slug).catch(() => null);
  if (!songId) return null;
  const [{ data: song }, { count }, { data: melodies }] = await Promise.all([
    supabase.from("songs").select(SONG_SELECT).eq("id", songId).maybeSingle(),
    supabaseAdmin().from("user_songs").select("song_id", { count: "exact", head: true }).eq("song_id", songId),
    supabase.rpc("song_melodies", { p_song_id: songId }),
  ]);
  if (!song || enrichmentInProgress(song as any)) return null;
  return { song, popularity: count ?? 0, melodies: (melodies as SongMelodies | null) ?? null };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = supabaseAnon();
  const songId = await resolveSongId(supabase, slug).catch(() => null);
  const { data } = songId
    ? await supabase.from("songs").select("slug, title, display_artist, byline, first_line").eq("id", songId).single()
    : { data: null };
  if (!data) return { title: "Song" };
  const title = data.title;
  // How the song is known: its recording artists, or its writers / tradition (byline, migration 204).
  const artist = (data as any).byline ?? (data as any).display_artist;
  const byRecording = artist === (data as any).display_artist;
  const firstLine = (data as any).first_line;
  const description = [
    artist ? (byRecording ? `"${title}" by ${artist}.` : `"${title}" (${artist}).`) : `"${title}".`,
    firstLine ? `Starts with: "${firstLine}".` : null,
    "Add it to your repertoire and find musicians to jam with on SingJam.",
  ].filter(Boolean).join(" ");
  return {
    title: artist ? `${title} | ${artist}` : title,
    description,
    alternates: { canonical: `/songs/${(data as any).slug}` },
    openGraph: { title: artist ? `${title} | ${artist}` : title, description },
  };
}

export default async function SongPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const initial = await loadSong(slug);
  return (
    <>
      <SongPageContent key={slug} initial={initial} />
      {initial && <JsonLd data={songJsonLd(initial.song, `${SITE_URL}/songs/${initial.song.slug}`)} />}
    </>
  );
}
