import Link from "next/link";
import { FormattedDate } from "@/components/FormattedTime";
import SongReportActions from "@/components/SongReportActions";

export type SongReportRow = {
  id: string;
  areas: string;
  note: string;
  sourceUrl: string | null;
  createdAt: string;
  songTitle: string;
  songHref: string;
  pageHref: string;
  artist: string | null;
  reporter: string | null;
};

const DATE = { month: "short", day: "numeric", year: "numeric" } as const;

export default function SongReportQueue({ rows }: { rows: SongReportRow[] }) {
  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      {rows.map((r) => (
        <li key={r.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0 space-y-1">
            <Link href={r.songHref} className="block w-fit max-w-full truncate text-sm font-medium text-zinc-900 hover:underline">
              {r.songTitle}
            </Link>
            {r.artist && <p className="truncate text-xs text-zinc-500">{r.artist}</p>}
            <p className="text-xs">
              <Link href={r.pageHref} target="_blank" className="text-amber-600 hover:underline">
                Open song page ↗
              </Link>
            </p>
            <div className="space-y-1 border-l-2 border-red-300 pl-3 pt-1">
              <p className="text-xs text-zinc-500">
                <span className="text-sm font-semibold text-red-600">{r.areas}</span>
                {r.reporter ? ` · reported by ${r.reporter}` : ""} · <FormattedDate iso={r.createdAt} options={DATE} />
              </p>
              <p className="whitespace-pre-wrap text-sm text-zinc-700">{r.note}</p>
              {r.sourceUrl && (
                <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="block w-fit max-w-full truncate text-xs text-amber-600 hover:underline">
                  Source ↗
                </a>
              )}
            </div>
          </div>
          <SongReportActions reportId={r.id} />
        </li>
      ))}
    </ul>
  );
}
