export default function AssistantGuideLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-4 w-32 animate-pulse rounded bg-zinc-100" />
        <div className="h-6 w-80 animate-pulse rounded bg-zinc-200" />
        <div className="h-3 w-full max-w-xl animate-pulse rounded bg-zinc-100" />
      </div>
      <div className="h-[60vh] animate-pulse rounded-2xl border border-zinc-200 bg-zinc-50" />
      <div className="h-10 w-full max-w-xl animate-pulse rounded-lg bg-zinc-100" />
      <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5 px-5 py-4">
            <div className="h-4 w-52 animate-pulse rounded bg-zinc-200" />
            <div className="h-3 w-72 animate-pulse rounded bg-zinc-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
