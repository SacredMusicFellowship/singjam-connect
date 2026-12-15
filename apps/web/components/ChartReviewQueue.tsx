"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CHART_QUEUE_DEFAULT_DIR, sortChartQueue, type ChartQueueSort } from "@singjam/core";
import Select from "@/components/Select";
import { FormattedDate } from "@/components/FormattedTime";
import ChartReviewActions from "@/components/ChartReviewActions";
import UseSuggestedChart from "@/components/UseSuggestedChart";

export type QueueComment = {
  id: string;
  kind: string;
  body: string;
  createdAt: string;
  author: string | null;
  reason: string | null;
  suggestedUrl: string | null;
  otherChartUrl: string | null;
};

export type QueueRow = {
  id: string;
  url: string;
  createdAt: string;
  songTitle: string;
  songHref: string;
  artist: string | null;
  adder: string | null;
  reportedAt: string | null;
  // Reports nobody has dealt with yet; the thread holds everything else.
  reports: QueueComment[];
  thread: QueueComment[];
};

const SORTS: { key: ChartQueueSort; label: string }[] = [
  { key: "reported", label: "Reported" },
  { key: "song", label: "Song" },
  { key: "adder", label: "Added by" },
  { key: "added", label: "Date added" },
];

const KIND_LABEL: Record<string, string> = {
  report: "Reported",
  approve: "Kept",
  reject: "Removed",
  replace: "Replaced",
};

const DATE = { month: "short", day: "numeric", year: "numeric" } as const;

export default function ChartReviewQueue({ rows }: { rows: QueueRow[] }) {
  const [sort, setSort] = useState<{ col: ChartQueueSort; dir: "asc" | "desc" }>({ col: "reported", dir: "desc" });

  function toggleSort(col: ChartQueueSort) {
    setSort((prev) => (prev.col === col ? { col, dir: prev.dir === "asc" ? "desc" : "asc" } : { col, dir: CHART_QUEUE_DEFAULT_DIR[col] }));
  }

  const sorted = useMemo(() => sortChartQueue(rows, sort.col, sort.dir), [rows, sort]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 sm:w-fit">
        <label htmlFor="chart-queue-sort" className="text-xs font-medium text-slate-500">
          Sort by
        </label>
        <Select
          id="chart-queue-sort"
          value={sort.col}
          onChange={(e) => toggleSort(e.target.value as ChartQueueSort)}
          shape="pill"
          size="sm"
          wrapperClassName="flex-1 sm:w-40 sm:flex-none"
        >
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </Select>
        <button
          onClick={() => setSort((prev) => ({ ...prev, dir: prev.dir === "asc" ? "desc" : "asc" }))}
          className="rounded-full border border-slate-200 px-2 py-1 text-sm text-slate-500"
          aria-label={sort.dir === "asc" ? "Sort ascending" : "Sort descending"}
        >
          {sort.dir === "asc" ? "↑" : "↓"}
        </button>
      </div>

      <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {sorted.map((r) => {
          return (
            <div key={r.id} className="space-y-3 px-5 py-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0 space-y-1">
                  <Link href={r.songHref} className="block w-fit max-w-full truncate text-sm font-medium text-zinc-900 hover:underline">
                    {r.songTitle}
                  </Link>
                  {r.artist && <p className="truncate text-xs text-zinc-500">{r.artist}</p>}
                  <p className="flex flex-wrap gap-x-3 text-xs">
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:underline">
                      Open chart ↗
                    </a>
                  </p>
                  <p className="text-xs text-zinc-400">
                    {r.adder ? `Added by ${r.adder}` : "Existing chart"} · <FormattedDate iso={r.createdAt} options={DATE} />
                  </p>
                </div>
                <ul className="space-y-3 sm:col-span-2 sm:row-start-2">
                  {r.reports.map((c) => (
                    <li key={c.id} className="space-y-1 border-l-2 border-red-300 pl-3">
                      <p className="text-xs text-zinc-500">
                        <span className="text-sm font-semibold text-red-600">{c.reason ?? "Reported"}</span>
                        {c.author ? ` · reported by ${c.author}` : ""} · <FormattedDate iso={c.createdAt} options={DATE} />
                      </p>
                      {c.body !== c.reason && <p className="whitespace-pre-wrap text-sm text-zinc-700">{c.body}</p>}
                      {c.suggestedUrl && (
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <a href={c.suggestedUrl} target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:underline">
                            Open suggested chart ↗
                          </a>
                          <UseSuggestedChart submissionId={r.id} url={c.suggestedUrl} />
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="sm:col-start-2 sm:row-start-1">
                  <ChartReviewActions submissionId={r.id} />
                </div>
              </div>
              {r.thread.length > 0 && (
                <ul className="space-y-2 rounded-xl bg-zinc-50 px-3 py-2.5">
                  {r.thread.map((c) => {
                    const label = KIND_LABEL[c.kind];
                    return (
                      <li key={c.id} className="text-xs">
                        <p className="text-zinc-400">
                          {[c.author, label, c.reason].filter(Boolean).join(" · ")}
                          {(c.author || label) && " · "}
                          <FormattedDate iso={c.createdAt} options={DATE} />
                          {c.otherChartUrl && (
                            <>
                              {" · "}
                              <a href={c.otherChartUrl} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:underline">
                                another chart ↗
                              </a>
                            </>
                          )}
                        </p>
                        {c.body !== c.reason && <p className="whitespace-pre-wrap text-zinc-700">{c.body}</p>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
