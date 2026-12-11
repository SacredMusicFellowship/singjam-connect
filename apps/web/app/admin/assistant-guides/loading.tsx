export default function AssistantGuidesLoading() {
  return (
    <div className="max-w-2xl space-y-4">
      <div className="space-y-1.5">
        <div className="h-6 w-44 animate-pulse rounded bg-zinc-200" />
        <div className="h-3 w-80 animate-pulse rounded bg-zinc-100" />
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-4">
        <div className="h-4 w-64 animate-pulse rounded bg-zinc-200" />
        <div className="mt-1.5 h-3 w-48 animate-pulse rounded bg-zinc-100" />
      </div>
    </div>
  );
}
