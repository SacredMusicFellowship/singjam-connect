import Link from "next/link";
import { browsePath, settingMelody, songCardPills, type TextGroup } from "@singjam/core";
import type { BrowseSongRow } from "@/lib/browse";

// One text on a songwriter's page who wrote its words, with each melody it's sung to.
// You know a setting rather than the words alone, so adding is on each setting's page.
export default function TextGroupCard({ text }: { text: TextGroup<BrowseSongRow> }) {
  const first = text.rows[0];
  const pills = songCardPills({ forms: first.forms, occasions: first.occasions, genres: first.genres, communities: first.communities, languages: first.languages });
  return (
    <div className="rounded-2xl border border-zinc-200 p-4 shadow-sm hover:border-zinc-300">
      <Link prefetch={false} href={browsePath("text", text.slug)} className="font-medium hover:text-amber-600">{text.title}</Link>
      <div className="text-sm text-zinc-500">
        Words · sung to{" "}
        {text.rows.map((r, i) => (
          <span key={r.song_id}>
            {i > 0 && ", "}
            <Link prefetch={false} href={`/songs/${r.slug ?? r.song_id}`} className="text-zinc-700 hover:text-amber-600">{settingMelody(r)}</Link>
          </span>
        ))}
      </div>
      {pills.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {pills.map((p) => (
            <Link prefetch={false} key={`${p.type}:${p.name}`} href={browsePath(p.type, p.slug)} className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-500 hover:border-amber-300 hover:text-amber-700">
              {p.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
