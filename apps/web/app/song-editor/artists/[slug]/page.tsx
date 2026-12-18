import { notFound } from "next/navigation";
import { fetchAllRows } from "@singjam/core";
import { getServerSupabase } from "@/lib/supabase/cached";
import ArtistEditor from "@/components/catalog/ArtistEditor";

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await getServerSupabase();
  const { data: artist } = await supabase
    .from("artists")
    .select("id, name, slug, person:people(id, name, slug)")
    .eq("slug", decodeURIComponent(slug))
    .maybeSingle();
  if (!artist) notFound();
  const [people, linked] = await Promise.all([
    fetchAllRows<{ id: string; name: string }>((f, t) =>
      supabase.from("people").select("id, name").not("person_type", "in", "(tradition,unknown)").order("name").order("id").range(f, t)
    ),
    fetchAllRows<{ name: string; person_id: string }>((f, t) =>
      supabase.from("artists").select("name, person_id").not("person_id", "is", null).neq("id", artist.id).order("id").range(f, t)
    ),
  ]);
  const a = artist as any;
  return (
    <ArtistEditor
      artist={{ id: a.id, name: a.name, slug: a.slug }}
      person={a.person ?? null}
      people={people}
      linkedElsewhere={Object.fromEntries(linked.map((l) => [l.person_id, l.name]))}
    />
  );
}
