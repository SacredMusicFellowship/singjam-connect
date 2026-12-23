"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { jamImageFor, memberFullName } from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { FormattedDate, FormattedTime } from "@/components/FormattedTime";

const HOME_LIMIT = 3;

type CommunityJam = {
  id: string;
  short_code: string | null;
  name: string | null;
  starts_at: string;
  ends_at: string | null;
  timezone: string | null;
  neighborhood: string | null;
  image_url: string | null;
  image_focal_point: string | null;
  image_list_url: string | null;
  host: { display_name: string | null; last_name: string | null; username: string | null } | null;
};

function CommunityJamCard({ jam }: { jam: CommunityJam }) {
  const name = jam.name ?? "Community jam";
  const thumb = jamImageFor(jam, "list");
  const hostLabel = jam.host
    ? memberFullName(jam.host)
    : null;

  return (
    <div className="group relative flex h-32 overflow-hidden rounded-2xl border sm:h-36 border-zinc-200 bg-white transition-colors hover:border-zinc-300">
      {thumb ? (
        <div className="relative aspect-square h-full shrink-0 overflow-hidden bg-black">
          <Image
            src={thumb.src}
            alt={name}
            fill
            className="object-cover object-[var(--pos)]"
            style={{ "--pos": thumb.position } as CSSProperties}
            sizes="144px"
          />
        </div>
      ) : (
        <div className="shrink-0 w-20 flex flex-col items-center justify-center bg-zinc-50 border-r border-zinc-100 px-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
            <FormattedDate iso={jam.starts_at} timezone={jam.timezone} options={{ weekday: "short" }} />
          </span>
          <span className="text-3xl font-bold text-zinc-900 leading-none">
            <FormattedDate iso={jam.starts_at} timezone={jam.timezone} options={{ day: "numeric" }} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
            <FormattedDate iso={jam.starts_at} timezone={jam.timezone} options={{ month: "short" }} />
          </span>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-center p-3 sm:p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-sky-600 mb-0.5">Public</p>
        <p className="font-semibold text-zinc-900 truncate">{name}</p>
        <p className="truncate text-xs text-zinc-500 mt-0.5">
          <FormattedDate iso={jam.starts_at} timezone={jam.timezone} options={{ weekday: "short", month: "short", day: "numeric" }} />
          {" · "}
          <FormattedTime iso={jam.starts_at} timezone={jam.timezone} options={jam.ends_at ? { timeZoneName: undefined } : undefined} />
          {jam.ends_at && <> – <FormattedTime iso={jam.ends_at} timezone={jam.timezone} /></>}
        </p>
        {(jam.neighborhood || hostLabel) && (
          <p className="truncate text-xs text-zinc-400 mt-0.5">
            {jam.neighborhood}
            {jam.neighborhood && hostLabel && " · "}
            {hostLabel && (
              <>
                Hosted by <span className="font-medium text-zinc-500">{hostLabel}</span>
              </>
            )}
          </p>
        )}
        <p className="mt-1.5 text-xs font-medium text-zinc-500 group-hover:text-zinc-700">Details →</p>
      </div>
      <Link prefetch={false} href={`/jam/${jam.short_code ?? jam.id}`} className="absolute inset-0 z-0" aria-label={name} />
    </div>
  );
}

function CommunityJamCardSkeleton() {
  return (
    <div className="flex h-32 overflow-hidden rounded-2xl border border-zinc-200 bg-white sm:h-36">
      <div className="shrink-0 w-20 animate-pulse bg-zinc-100 border-r border-zinc-100" />
      <div className="flex-1 p-4 space-y-2 self-center">
        <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-200" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
      </div>
    </div>
  );
}

function PromptCard({ href, title, body, cta }: { href: string; title: string; body: string; cta: string }) {
  return (
    <Link
      prefetch={false}
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 transition-colors hover:border-amber-300 sm:p-5"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100">
        <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-zinc-900">{title}</p>
        <p className="mt-0.5 text-sm text-zinc-500">{body}</p>
        <p className="mt-1.5 text-sm font-medium text-amber-600 group-hover:text-amber-500">{cta} →</p>
      </div>
    </Link>
  );
}

// With none coming up, anyone is asked to post one rather than promised jams
// that aren't there.
function PostAJamCard() {
  return (
    <PromptCard
      href="/jam/new"
      title="Host a jam"
      body="Running a jam in a park, pub or living room? List it here so singers can find it."
      cta="Post a jam"
    />
  );
}

// Members see the jams themselves; visitors get a sign-in card, so the home
// page's public HTML never carries a community jam's details.
export default function CommunityJams({ hasUpcoming }: { hasUpcoming: boolean }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [jams, setJams] = useState<CommunityJam[] | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const supabase = supabaseBrowser();
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;
      setSignedIn(!!session);
      if (!session || !hasUpcoming) return;
      const { data, count } = await supabase
        .from("jams")
        .select("id, short_code, name, starts_at, ends_at, timezone, neighborhood, image_url, image_focal_point, image_list_url, host:profiles!jams_host_user_id_fkey(display_name, last_name, username)", { count: "exact" })
        .eq("visibility", "community")
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(HOME_LIMIT);
      if (cancelled) return;
      setJams((data ?? []) as unknown as CommunityJam[]);
      setTotal(count ?? 0);
    })();
    return () => { cancelled = true; };
  }, [hasUpcoming]);

  if (signedIn === null) return null;

  if (!hasUpcoming) return <PostAJamCard />;

  if (!signedIn) {
    return (
      <PromptCard
        href="/auth?next=/jams"
        title="Community jams"
        body="Open jams in parks, pubs and living rooms."
        cta="Sign in to see them"
      />
    );
  }

  if (jams === null) {
    return (
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-700">Community jams</h2>
        <div className="grid gap-3">
          <CommunityJamCardSkeleton />
        </div>
      </section>
    );
  }

  if (jams.length === 0) return <PostAJamCard />;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-zinc-700">Community jams</h2>
      <div className="grid gap-3">
        {jams.map((jam) => <CommunityJamCard key={jam.id} jam={jam} />)}
      </div>
      {total > jams.length && (
        <Link prefetch={false} href="/jams" className="inline-block text-xs font-medium text-amber-600 hover:text-amber-500">
          See all {total} community jams →
        </Link>
      )}
    </section>
  );
}
