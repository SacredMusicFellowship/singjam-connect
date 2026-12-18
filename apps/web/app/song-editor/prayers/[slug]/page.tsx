import { notFound } from "next/navigation";
import { fetchAllRows, loadPrayers } from "@singjam/core";
import { getServerSupabase } from "@/lib/supabase/cached";
import PrayerEditor from "@/components/catalog/PrayerEditor";

const RELATION: Record<string, string> = { quoted: "quotes it", paraphrase: "a paraphrase", metrical: "a metrical version", inspired: "inspired by it" };

export default async function PrayerEditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await getServerSupabase();
  const prayers = await loadPrayers(supabase);
  const prayer = prayers.find((p) => p.slug === decodeURIComponent(slug));
  if (!prayer) notFound();
  const [songs, texts] = await Promise.all([
    fetchAllRows<any>((f, t) => supabase.from("song_sources").select("id, relation, songs(id, slug, title)").eq("prayer_id", prayer.id).order("id").range(f, t)),
    fetchAllRows<any>((f, t) => supabase.from("text_sources").select("id, relation, texts(slug, title)").eq("prayer_id", prayer.id).order("id").range(f, t)),
  ]);
  return (
    <PrayerEditor
      prayer={prayer}
      prayers={prayers}
      songs={songs.filter((r) => r.songs).map((r) => ({ href: `/song-editor/songs/${r.songs.slug ?? r.songs.id}`, title: r.songs.title, relation: RELATION[r.relation] ?? r.relation }))}
      texts={texts.filter((r) => r.texts).map((r) => ({ href: `/song-editor/texts/${r.texts.slug}`, title: r.texts.title, relation: RELATION[r.relation] ?? r.relation }))}
    />
  );
}
