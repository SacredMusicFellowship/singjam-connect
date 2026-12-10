import type { Metadata } from "next";
import { playSlugs } from "@singjam/core";
import { supabaseAnon } from "@/lib/supabase/anon";
import PlayGame from "@/components/play/PlayGame";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/play" },
  title: "How do you know the songs you know?",
  description: "A two-minute song game. Find out how many songs you already know, where they came from, and something new to try. No sign-up to play.",
  openGraph: {
    title: "How do you know the songs you know?",
    description: "A two-minute song game. Find out how many songs you already know, and where they came from.",
  },
};

export default async function PlayPage() {
  const slugs = playSlugs();
  const { data, error } = await supabaseAnon().from("songs").select("id, slug, title").in("slug", slugs);
  if (error) throw error;
  const titles = Object.fromEntries((data ?? []).map((s) => [s.slug, s.title]));
  const ids = Object.fromEntries((data ?? []).map((s) => [s.slug, s.id]));
  return <PlayGame titles={titles} ids={ids} />;
}
