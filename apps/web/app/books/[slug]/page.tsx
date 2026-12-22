import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadCollectionPage } from "@/lib/collections";
import { loadBrowseSongs } from "@/lib/browse";
import BrowseSongList from "@/components/browse/BrowseSongList";

const BOOK_SORT_OPTIONS = ["book_order", "popularity", "title_asc", "title_desc"] as const;

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

const KIND_LABEL: Record<string, string> = {
  songbook: "Songbook",
  hymnal: "Hymnal",
  tunebook: "Tunebook",
  siddur: "Siddur",
  bencher: "Bencher",
  standard_list: "List",
  catalogue: "Catalogue",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const book = await loadCollectionPage((await params).slug);
  if (!book) return { title: "Songbook" };
  const title = book.edition ? `${book.name}, ${book.edition}` : book.name;
  return {
    title,
    description: `${book.entries.length} songs on SingJam from ${title}.`,
    alternates: { canonical: `/books/${book.slug}` },
  };
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const book = await loadCollectionPage((await params).slug);
  if (!book) notFound();

  const songIds = [...new Set(book.entries.map((e) => e.songId))];
  const { songs, members } = await loadBrowseSongs(songIds);

  // Book order: a song's first occurrence decides its place; a song printed
  // twice (a hymn under two headings) keeps both refs in its one card.
  const orderIndex = new Map(songIds.map((id, i) => [id, i]));
  const orderedSongs = [...songs].sort((a, b) => orderIndex.get(a.song_id)! - orderIndex.get(b.song_id)!);
  const roles: Record<string, string> = {};
  for (const entry of book.entries) {
    const ref = entry.number ?? (entry.page ? `p. ${entry.page}` : null);
    if (!ref) continue;
    roles[entry.songId] = roles[entry.songId] ? `${roles[entry.songId]} · ${ref}` : ref;
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-wide text-amber-700">{KIND_LABEL[book.kind] ?? "Songbook"}</p>
        <h1 className="text-2xl font-semibold text-slate-900 text-balance">
          {book.name}{book.edition ? <span className="text-slate-500">, {book.edition}</span> : null}
        </h1>
        <p className="text-sm text-slate-500">
          {[book.publisher, book.year].filter(Boolean).join(" · ")}
          {(book.publisher || book.year) && book.entries.length > 0 && " · "}
          {book.entries.length > 0 && `${book.entries.length} song${book.entries.length === 1 ? "" : "s"} on SingJam`}
          {members > 0 && ` · ${members} member${members === 1 ? "" : "s"} know${members === 1 ? "s" : ""} at least one`}
        </p>
      </div>

      {book.notes && <p className="max-w-prose text-sm text-slate-600">{book.notes}</p>}

      {book.entries.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-8 text-center text-sm text-zinc-500">No songs linked to this book yet.</div>
      ) : (
        <BrowseSongList songs={orderedSongs} roles={roles} initialSort="book_order" sortOptions={[...BOOK_SORT_OPTIONS]} />
      )}
    </div>
  );
}
