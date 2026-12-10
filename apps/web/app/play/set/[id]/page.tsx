import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PlayCard } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";
import { resolveSetId } from "@/lib/shortRef";
import PlayGame from "@/components/play/PlayGame";

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

type SetSongRow = { songs: { id: string; slug: string; title: string; display_artist: string | null } | null };

async function loadSet(ref: string) {
  const id = await resolveSetId(ref);
  if (!id) return null;
  const supabase = supabaseAnon();
  const { data: set } = await supabase.from("sets").select("id, name, link_sharing").eq("id", id).maybeSingle();
  if (!set) return null;
  if (set.link_sharing !== "public") return { name: set.name as string, songs: null };
  const { data, error } = await supabase
    .from("set_songs")
    .select("songs(id, slug, title, display_artist)")
    .eq("set_id", id)
    .order("position", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  const songs = ((data ?? []) as unknown as SetSongRow[]).flatMap((r) => (r.songs ? [r.songs] : []));
  return { name: set.name as string, songs };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const set = await loadSet((await params).id);
  const name = set?.name ?? "a set";
  return {
    title: `Which songs from ${name} do you know?`,
    description: "Tap the songs you already knew and keep them in your songbook. Two minutes.",
    robots: { index: false },
  };
}

export default async function PlaySetPage({ params }: { params: Promise<{ id: string }> }) {
  const set = await loadSet((await params).id);
  if (!set) notFound();
  if (!set.songs) {
    return (
      <div className="rounded-2xl bg-slate-900 px-6 py-10 text-white">
        <p className="text-lg font-semibold">This set isn't public, so it can't be played here.</p>
        <Link href="/play" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-400">Play the song game instead</Link>
      </div>
    );
  }
  const unique = [...new Map(set.songs.map((s) => [s.slug, s])).values()];
  const deck: PlayCard[] = unique.map((s) => ({ slug: s.slug, label: s.display_artist ?? "", from: "set" }));
  const titles = Object.fromEntries(unique.map((s) => [s.slug, s.title]));
  const ids = Object.fromEntries(unique.map((s) => [s.slug, s.id]));
  return <PlayGame titles={titles} ids={ids} set={{ name: set.name, deck }} />;
}
