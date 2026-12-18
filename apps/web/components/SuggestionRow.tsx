"use client";

// One suggested change in a "Suggest improvements" review: what's there now,
// struck through, and the suggestion, ticked to apply. The badge says where a
// suggestion one source gave comes from; agreed ones carry none.
export default function SuggestionRow({
  label,
  current,
  suggested,
  source,
  accepted,
  onChange,
}: {
  label: string;
  current: string;
  suggested: string;
  source: null | "unconfirmed" | { title?: string; name?: string; url: string };
  accepted: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-violet-100 bg-white px-3 py-2.5">
      <input
        type="checkbox"
        checked={accepted}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-violet-600"
      />
      <div className="min-w-0 flex-1 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        {source === "unconfirmed" && (
          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">unconfirmed</span>
        )}
        {source && source !== "unconfirmed" && (
          <a href={source.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
            className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 hover:bg-sky-200">
            from {source.name ?? "Wikipedia"}
          </a>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          {current && (
            <>
              <span className="text-slate-400 line-through">{current}</span>
              <span className="text-slate-400">→</span>
            </>
          )}
          <span className="font-medium text-violet-700">{suggested}</span>
        </div>
      </div>
    </label>
  );
}
