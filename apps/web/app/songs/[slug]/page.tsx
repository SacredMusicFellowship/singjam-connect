import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { dataOrThrow, enrichmentInProgress, songJsonLd, type SongMelodies } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";
import { songTag, supabaseCatalogue } from "@/lib/supabase/catalogue";
import { resolveSongId } from "@/lib/resolveSongId";
import { SONG_SELECT } from "@/lib/songSelect";
import SongPageContent, { type InitialSong } from "@/components/SongPageContent";
import JsonLd from "@/components/JsonLd";
import { SITE_URL } from "@/lib/stripe";

export const revalidate = 604800;

// Pre-builds only the most recently touched songs — the ones a catalogue
// batch or a crawl burst hits first and hardest (ENG-282) — rather than the
// whole catalogue, so neither a deploy nor a local build-check ever fans out
// into thousands of cold renders at once. Every other song still renders (and
// then caches) on its first request, exactly as before.
const PREBUILT_SONGS = 300;

export async function generateStaticParams() {
  const db = supabaseAnon();
  // Next.js doesn't retry this step. Three tries, 3 and then 6 seconds apart, outlast a short database
  // hiccup. If they all fail the build does too, rather than going live with no song pages ready.
  for (let attempt = 1; ; attempt++) {
    const { data, error } = await db
      .from("songs")
      .select("slug")
      .not("slug", "is", null)
      .order("updated_at", { ascending: false })
      .limit(PREBUILT_SONGS);
    if (!error) return data.map((r) => ({ slug: r.slug as string }));
    if (attempt === 3) throw error;
    await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
  }
}

// The public part of the page, in the served HTML for crawlers that don't run
// JavaScript. A song still filling itself in is left to the browser, so the
// cache never holds its half-finished state; the page refreshes when it finishes.
// A failed read throws, so it's never cached as a page without the song. Null: no such song.
const loadSong = cache(async (slug: string): Promise<InitialSong | "filling in" | null> => {
  const songId = await resolveSongId(supabaseCatalogue(), slug);
  if (!songId) return null;
  const supabase = supabaseCatalogue(songTag(songId));
  const [song, melodies] = await Promise.all([
    supabase.from("songs").select(SONG_SELECT).eq("id", songId).maybeSingle().then(dataOrThrow),
    supabase.rpc("song_melodies", { p_song_id: songId }).then(dataOrThrow),
  ]);
  if (!song) return null;
  if (enrichmentInProgress(song as any)) return "filling in";
  return { song, melodies: (melodies as SongMelodies | null) ?? null };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const songId = await resolveSongId(supabaseCatalogue(), slug);
  const data = songId
    ? await supabaseCatalogue(songTag(songId)).from("songs").select("slug, title, display_artist, byline, first_line").eq("id", songId).maybeSingle().then(dataOrThrow)
    : null;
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
    openGraph: {
      title: artist ? `${title} | ${artist}` : title,
      description,
      images: [{ url: "/og/song.png", width: 1200, height: 630, alt: "Song on SingJam" }],
    },
  };
}

export default async function SongPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loaded = await loadSong(slug);
  if (!loaded) notFound();
  const initial = loaded === "filling in" ? null : loaded;
  return (
    <>
      <SongPageContent key={slug} initial={initial} />
      {initial && <JsonLd data={songJsonLd(initial.song, `${SITE_URL}/songs/${initial.song.slug}`)} />}
    </>
  );
}
