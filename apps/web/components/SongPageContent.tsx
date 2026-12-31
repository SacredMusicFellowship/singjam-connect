"use client";

import { browsePath, bylineCredits, scoreSiteName, songModeCredits, songOrigin, songPartOrigin, CONFIDENCE_STYLES, earliestSongDate, formatJammers, formatYear, isUuid, songTagNames, songTagRefs, TAG_TYPE_LABELS, type ConfidenceLevel, type SongTagRow, type TagContext, memberFullName } from "@singjam/core";
import { SpotifyEmbed, YouTubeEmbed } from "@/components/MediaEmbeds";
import { Fragment, useEffect, useRef, useState } from "react";
import { useParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import CreditLinks from "@/components/CreditLinks";
import { sortByLastName, setsAcceptingSongs, sortRecordingsByYear, enrichmentInProgress, songCreditLines, ENRICHMENT_WAIT_MS, knownTuneHint, NO_MELODIES, UNKNOWN_RECORDING_ARTIST, youTubeVideoId, wordsTabs, type SongMelodies as Melodies } from "@singjam/core";
import SongMelodies from "@/components/SongMelodies";
import TextWords from "@/components/texts/TextWords";
import { supabaseBrowser } from "@/lib/supabase/client";
import RepertoireButton from "@/components/RepertoireButton";
import MySongNotes from "@/components/MySongNotes";
import MyKeySelect from "@/components/MyKeySelect";
import AddToSetPanel from "@/components/AddToSetPanel";
import ChordChartSlot from "@/components/ChordChartSlot";
import ReportSongButton from "@/components/ReportSongButton";
import { resolveSongId } from "@/lib/resolveSongId";
import { SONG_SELECT } from "@/lib/songSelect";

function TagRow({ label, tags }: { label: string; tags: (string | { name: string; href: string | null })[] }) {
  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className="text-xs font-medium text-slate-500 w-20 shrink-0">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => {
          const tag = typeof t === "string" ? { name: t, href: null } : t;
          return tag.href ? (
            <Link prefetch={false} key={tag.name} href={tag.href} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600 hover:bg-amber-100 hover:text-amber-800">
              {tag.name}
            </Link>
          ) : (
            <span key={tag.name} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
              {tag.name}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function JammerRow({ level, label, jammers }: { level: ConfidenceLevel; label: string; jammers: { name: string; username: string }[] }) {
  const style = CONFIDENCE_STYLES[level];
  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`text-xs font-medium w-16 shrink-0 ${style.label}`}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {jammers.map((j, i) => (
          <Link prefetch={false} key={i} href={`/u/${j.username}`}
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium hover:opacity-80 ${style.pill} ${style.pillText}`}>
            {j.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

type SongData = {
  song: any;
  isAdmin: boolean;
  isSongEditor: boolean;
  isLoggedIn: boolean;
  singingVoice: string | null;
  userSongConfidence: string | null;
  // Null until the browser has counted, or if it couldn't: the cached page leaves it out, since it
  // would go stale.
  popularity: number | null;
  // False while the page shows the server's copy and the viewer's own
  // repertoire, role and sign-in state are still loading.
  viewerLoaded: boolean;
};

export type InitialSong = { song: any; melodies: Melodies | null };

type JammerEntry = { name: string; username: string };
type SongUsers = {
  lead: JammerEntry[];
  support: JammerEntry[];
  learn: JammerEntry[];
};

// Some browsers (Chrome iOS) re-apply a stale scroll offset after the
// client-fetched content lands, so the page opens scrolled down. They ignore
// the Blink-only overflow-anchor fix in the root layout, so after the content
// mounts we briefly pin the viewport to the top — unless the user has already
// scrolled on purpose, or arrived via back/forward (where the browser is
// legitimately restoring their old position).
let lastPopstate = 0;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { lastPopstate = Date.now(); });
}

function usePinToTopOnLoad(loaded: boolean) {
  const userScrolledRef = useRef(false);

  useEffect(() => {
    const mark = () => { userScrolledRef.current = true; };
    window.addEventListener("touchstart", mark, { passive: true });
    window.addEventListener("wheel", mark, { passive: true });
    window.addEventListener("keydown", mark);
    return () => {
      window.removeEventListener("touchstart", mark);
      window.removeEventListener("wheel", mark);
      window.removeEventListener("keydown", mark);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (Date.now() - lastPopstate < 3000) return;
    const start = performance.now();
    let raf = requestAnimationFrame(function pin() {
      if (userScrolledRef.current) return;
      if (window.scrollY > 0) window.scrollTo(0, 0);
      if (performance.now() - start < 800) raf = requestAnimationFrame(pin);
    });
    return () => cancelAnimationFrame(raf);
  }, [loaded]);
}

export default function SongPageContent({ initial }: { initial: InitialSong | null }) {
  const params = useParams()!;
  const slug = params.slug as string;
  const router = useRouter();
  const pathname = usePathname()!;
  const [data, setData] = useState<SongData | null>(() =>
    initial
      ? { song: initial.song, isAdmin: false, isSongEditor: false, isLoggedIn: false, singingVoice: null, userSongConfidence: null, popularity: null, viewerLoaded: false }
      : null
  );
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [confidence, setConfidence] = useState<string | null>(null);
  const [myKey, setMyKey] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [songUsers, setSongUsers] = useState<SongUsers | null>(null);
  const [songUsersLoading, setSongUsersLoading] = useState(false);
  const [currentUserEntry, setCurrentUserEntry] = useState<JammerEntry | null>(null);
  const [userSets, setUserSets] = useState<{ id: string; name: string }[] | null>(null);
  const [songInSets, setSongInSets] = useState<Set<string>>(new Set());
  const [melodies, setMelodies] = useState<Melodies | null>(initial?.melodies ?? null);
  const melodiesFor = useRef<string | null>(null);
  const supabase = supabaseBrowser();

  usePinToTopOnLoad(data !== null);

  useEffect(() => {
    (async () => {

      const [{ data: { user } }, songRes] = await Promise.all([
        supabase.auth.getUser(),
        resolveSongId(supabase, slug).then(async (id) =>
          id ? (await supabase.from("songs").select(SONG_SELECT).eq("id", id).maybeSingle()) : { data: null, error: null }
        ).catch((error) => ({ data: null, error })),
      ]);

      // A failed read says nothing about the song, so the one that was served stays.
      if (songRes.error) { setFailed(true); return; }
      if (!songRes.data) { setNotFound(true); return; }

      if (!isUuid(slug) && songRes.data.slug !== slug) {
        router.replace(`/songs/${songRes.data.slug}`);
      }

      const song = songRes.data;
      melodiesFor.current = song.id;
      supabase.rpc("song_melodies", { p_song_id: song.id }).then(({ data: m }) => {
        if (melodiesFor.current === song.id) setMelodies((m as Melodies | null) ?? NO_MELODIES);
      });

      const [profileRes, userSongRes, popularity] = await Promise.all([
        user
          ? supabase.from("profiles").select("role, singing_voice, display_name, last_name, username").eq("id", user.id).single()
          : Promise.resolve({ data: null }),
        user
          ? supabase.from("user_songs").select("confidence, key_note").eq("user_id", user.id).eq("song_id", song.id).maybeSingle()
          : Promise.resolve({ data: null }),
        fetch(`/api/songs/${song.id}/count`).then(async (r) => (r.ok ? ((await r.json()).count as number) : null)).catch(() => null),
      ]);

      const loadedConfidence = (userSongRes.data as any)?.confidence ?? null;
      const isAdmin = (profileRes.data as any)?.role === "admin";
      const isSongEditor = (profileRes.data as any)?.role === "song_editor";
      const isLoggedIn = user !== null;
      if (profileRes.data) {
        const p = profileRes.data as any;
        setCurrentUserEntry({
          name: memberFullName(p, { orUsername: false }) || "Unknown",
          username: p.username ?? "",
        });
      }
      setConfidence(loadedConfidence);
      setMyKey((userSongRes.data as any)?.key_note ?? null);
      setUserId(user?.id ?? null);
      setData({
        song,
        isAdmin,
        isSongEditor,
        isLoggedIn,
        singingVoice: (profileRes.data as any)?.singing_voice ?? null,
        userSongConfidence: loadedConfidence,
        popularity,
        viewerLoaded: true,
      });

      if (isLoggedIn) {
        setSongUsersLoading(true);
        try {
          const res = await fetch(`/api/songs/${song.id}/users`);
          setSongUsers(await res.json());
        } finally {
          setSongUsersLoading(false);
        }
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, attempt]);

  // A just-added song fills itself in over the next 10–30 seconds. Watch its row
  // and reload the details when the enrichment job finishes (or gives up).
  const songId = data?.song?.id as string | undefined;
  const fillingIn = !!data && enrichmentInProgress(data.song);
  useEffect(() => {
    if (!songId || !fillingIn) return;
    const reload = async () => {
      const { data: fresh } = await supabase.from("songs").select(SONG_SELECT).eq("id", songId).single();
      if (fresh) setData((prev) => (prev ? { ...prev, song: fresh } : prev));
    };
    const channel = supabase
      .channel(`song-fill-${songId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "songs", filter: `id=eq.${songId}` }, (payload: any) => {
        if (payload.new?.enrichment_finished_at) reload();
      })
      .subscribe();
    const started = Date.parse(data!.song.enrichment_started_at);
    const giveUp = setTimeout(reload, Math.max(0, started + ENRICHMENT_WAIT_MS - Date.now()) + 500);
    return () => {
      clearTimeout(giveUp);
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, fillingIn]);

  // Deleting the user_songs row takes the key with it; migration 179's trigger
  // deletes the private notes.
  async function handleRemoveFromRepertoire() {
    if (!userId || !data) return;
    setRemoving(true);
    const { error } = await supabase.from("user_songs").delete().eq("user_id", userId).eq("song_id", data.song.id);
    setRemoving(false);
    if (error) { alert(error.message); return; }
    setConfirmingRemove(false);
    setMyKey(null);
    handleConfidenceChange(null);
    router.refresh();
  }

  async function handleKeyChange(next: string | null) {
    if (!userId || !data) return;
    const prev = myKey;
    setMyKey(next);
    const { error } = await supabase.from("user_songs").update({ key_note: next }).eq("user_id", userId).eq("song_id", data.song.id);
    if (error) { setMyKey(prev); alert(error.message); }
  }

  function handleConfidenceChange(level: string | null) {
    setConfidence(level);
    if (!currentUserEntry) return;
    setSongUsers((prev) => {
      if (!prev) return prev;
      const without = (arr: JammerEntry[]) => arr.filter((j) => j.username !== currentUserEntry.username);
      const updated = { lead: without(prev.lead), support: without(prev.support), learn: without(prev.learn) };
      if (level === "lead" || level === "support" || level === "learn") {
        updated[level] = [...updated[level], currentUserEntry];
      }
      return updated;
    });
  }

  async function loadSetData() {
    const songId = data?.song?.id;
    const [setsJson, membership] = await Promise.all([
      userSets === null
        ? fetch("/api/sets").then((r) => (r.ok ? r.json() : { owned: [], collaborating: [] }))
        : null,
      songId ? supabase.from("set_songs").select("set_id").eq("song_id", songId) : null,
    ]);
    if (setsJson) setUserSets(setsAcceptingSongs([...(setsJson.owned ?? []), ...(setsJson.collaborating ?? [])]));
    if (membership?.data) setSongInSets(new Set(membership.data.map((r: any) => r.set_id)));
  }

  const failure = failed && (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700">
      Could not load {data ? "everything on this page" : "this song"}.{" "}
      <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="font-semibold underline">Try again</button>
    </div>
  );

  if (notFound) return <p className="text-sm text-slate-500">Song not found.</p>;
  if (!data) {
    if (failure) return failure;
    return (
      <div className="min-h-screen space-y-6">
        <div className="space-y-2">
          <div className="h-7 w-2/3 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-100" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-baseline gap-4">
              <div className="h-3 w-20 shrink-0 animate-pulse rounded bg-zinc-200" />
              <div className="flex flex-wrap gap-1.5">
                <div className="h-5 w-16 animate-pulse rounded-full bg-zinc-100" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
        <div className="h-10 w-32 animate-pulse rounded-xl bg-zinc-100" />
      </div>
    );
  }

  const { song, isAdmin, isSongEditor, isLoggedIn, singingVoice, userSongConfidence, popularity, viewerLoaded } = data;

  const composers = sortByLastName((song.song_composers as any[]).map((x: any) => x.people?.name).filter(Boolean));
  const lyricists = sortByLastName((song.song_lyricists as any[]).map((x: any) => x.people?.name).filter(Boolean));
  const tagRows = song.song_tags as SongTagRow[];
  const scoreSite = song.score_url ? scoreSiteName(song.score_url) : null;
  // "Maqam: Hicaz", "Usul: Sofyan" (migration 256), named by the tag's family.
  const modeRows = songModeCredits(song.card?.card_identity).map((c) => ({
    label: c.lead ? c.lead.replace(/: $/, "") : c.link?.kind === "rhythm" ? "Rhythm" : "Mode",
    tags: [{ name: c.text, href: c.link ? browsePath(c.link.kind, c.link.key) : null }],
  }));
  const personSlugs = new Map<string, string>(
    [...(song.song_composers as any[]), ...(song.song_lyricists as any[])].filter((x: any) => x.people?.slug).map((x: any) => [x.people.name, x.people.slug])
  );
  // Where "Traditional" comes from: the melody's / words' own tradition when set,
  // otherwise the song's general cultures and communities.
  const origins = (context: TagContext) => [...songTagNames(tagRows, "culture", context), ...songTagNames(tagRows, "community", context)];
  const musicCultures = origins("music").length ? origins("music") : origins("general");
  const lyricsCultures = origins("lyrics").length ? origins("lyrics") : origins("general");
  const recordingArtists = sortRecordingsByYear(
    (song.song_recording_artists as any[])
      .map((x: any) => ({ name: x.artists?.name as string, slug: (x.artists?.slug ?? null) as string | null, year: x.year as number | null, position: x.position as number | null, youtube_url: x.youtube_url as string | null, spotify_url: x.spotify_url as string | null }))
      .filter((x: any) => x.name)
  );
  const altTitles = (song.song_alternate_titles as any[]).map((x: any) => x.title as string).filter(Boolean);
  const people = (rows: any[]) => sortByLastName(rows.map((x: any) => x.people?.name).filter(Boolean))
    .map((name) => ({ name, slug: personSlugs.get(name) ?? null }));
  const origin = songOrigin((song as any).byline_origin);
  const creditLines = songCreditLines({
    composers: people(song.song_composers as any[]),
    lyricists: people((song.song_lyricists as any[]).filter((x) => x.part !== "added")),
    addedLyricists: people((song.song_lyricists as any[]).filter((x) => x.part === "added")),
    musicCultures, lyricsCultures, origin, musicOrigin: songPartOrigin(tagRows, "music"), lyricsOrigin: songPartOrigin(tagRows, "lyrics"), text: (song as any).texts, tune: (song as any).tunes,
    sources: (song as any).song_sources,
  });
  // Shown words carry the song's opening line and hook, so the Lyrics box gives
  // way to them and its links move into theirs.
  const wordsShown = wordsTabs((song as any).texts?.text_versions).length > 0;
  const lyricsLinks = song.genius_url || song.translation_url ? (
    <div className="flex flex-wrap gap-2">
      {song.genius_url && (
        <a href={song.genius_url} target="_blank" rel="noopener noreferrer"
          className="inline-block rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-amber-400 hover:text-amber-600">
          Full lyrics
        </a>
      )}
      {song.translation_url && (
        <a href={song.translation_url} target="_blank" rel="noopener noreferrer"
          className="inline-block rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-amber-400 hover:text-amber-600">
          Translation
        </a>
      )}
    </div>
  ) : null;
  const tagLists = (["genre", "form", "occasion", "community", "theme", "language", "culture"] as const)
    .map((type) => ({
      label: TAG_TYPE_LABELS[type],
      tags: songTagRefs(tagRows, type).map((t) => ({ name: t.name, href: t.slug ? browsePath(type, t.slug) : null })),
    }))
    .filter((t) => t.tags.length > 0);
  const songProductions = (song.song_productions as any[])
    .map((x: any) => x.productions)
    .filter((p: any): p is { name: string; year: number | null; slug: string | null } => !!p?.name);
  const earliestYear = earliestSongDate(song.year_written, song.year_written_precision, [song.year, ...recordingArtists.map((a: any) => a.year)]);
  const tonalityPills = song.tonality ? song.tonality.split(",").map((s: string) => s.trim()).filter(Boolean) : [];
  const meterPills = song.meter ? song.meter.split(",").map((s: string) => s.trim()).filter(Boolean) : [];

  function handleChartAdded(url: string) {
    setData((prev) => (prev ? { ...prev, song: { ...prev.song, chord_chart_url: url } } : prev));
  }

  return (
    <div className="space-y-6 pb-16">
      <div>
        <div>
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-bold text-slate-900">{song.title}</h1>
              {(isAdmin || isSongEditor) && (
                <Link
                  href={`${isAdmin ? "/admin/songs" : "/song-editor/songs"}/${song.slug ?? song.id}`}
                  className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Edit
                </Link>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {!!popularity && (
                <span className="text-sm text-slate-400">{formatJammers(popularity)}</span>
              )}
              {earliestYear && (
                <span className="text-sm text-slate-400">{earliestYear}</span>
              )}
            </div>
          </div>
          {/* Until enrichment decides who wrote and recorded it, the byline is only a guess. */}
          {fillingIn ? (
            <div className="mt-2 h-4 w-48 animate-pulse rounded bg-zinc-200" aria-label="Finding who wrote it" />
          ) : songProductions.length > 0 ? (
            <p className="mt-0.5 text-base text-slate-500">
              from{" "}
              {songProductions.map((p, i) => (
                <Fragment key={`${p.name}-${p.year}`}>
                  {i > 0 && ", "}
                  {p.slug ? (
                    <Link prefetch={false} href={browsePath("show", p.slug)} className="hover:text-amber-700 hover:underline"><em>{p.name}</em>{p.year ? ` (${p.year})` : null}</Link>
                  ) : (
                    <><em>{p.name}</em>{p.year ? ` (${p.year})` : null}</>
                  )}
                </Fragment>
              ))}
            </p>
          ) : song.byline ? (
            <p className="mt-0.5 text-base text-slate-500">
              <CreditLinks
                separator=""
                credits={bylineCredits(song.byline, { people: [...composers, ...lyricists], artists: recordingArtists.map((a: any) => a.name) }, origin)}
              />
            </p>
          ) : null}
          {altTitles.length > 0 && (
            <p className="mt-1 text-sm text-slate-400">aka: {altTitles.join(" · ")}</p>
          )}
          {failure ? (
            <div className="mt-3">{failure}</div>
          ) : !viewerLoaded ? (
            <div className="mt-3 h-10 w-32 animate-pulse rounded-xl bg-zinc-100" />
          ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <RepertoireButton songId={song.id} initialConfidence={confidence} singingVoice={singingVoice} onConfidenceChange={handleConfidenceChange} knownTune={knownTuneHint(melodies, confidence)}>
              {confidence && <MyKeySelect value={myKey} tonality={song.tonality} onChange={handleKeyChange} size="md" />}
              {confidence && (
                <AddToSetPanel
                  songId={song.id}
                  sets={userSets}
                  inSets={songInSets}
                  onOpen={loadSetData}
                  onAdded={(setId) => setSongInSets((prev) => new Set([...prev, setId]))}
                  onSetCreated={(s) => setUserSets((prev) => [s, ...(prev ?? [])])}
                />
              )}
              {confidence && (
                <ChordChartSlot
                  songId={song.id}
                  url={song.chord_chart_url}
                  score={song.score_url}
                  canAdd={isLoggedIn}
                  size="md"
                  onAdded={handleChartAdded}
                />
              )}
            </RepertoireButton>
            {!confidence && (
              <ChordChartSlot
                songId={song.id}
                url={song.chord_chart_url}
                score={song.score_url}
                canAdd={isLoggedIn}
                size="md"
                onAdded={handleChartAdded}
              />
            )}
          </div>
          )}
          {confidence && userId && <MySongNotes key={song.id} songId={song.id} userId={userId} className="mt-3" />}
          {viewerLoaded && (
            <div className="mt-2">
              <ReportSongButton songId={song.id} hasChart={!!song.chord_chart_url} isLoggedIn={isLoggedIn} signInHref={`/auth?next=${encodeURIComponent(pathname)}`} />
            </div>
          )}
          {fillingIn && (
            <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4" aria-live="polite">
              <p className="text-sm text-zinc-600">Finding the songwriters, years and tags…</p>
              <div className="mt-3 space-y-2">
                {["w-1/2", "w-1/3", "w-2/3"].map((w) => (
                  <div key={w} className="flex items-center gap-3">
                    <div className="h-3 w-20 shrink-0 animate-pulse rounded bg-zinc-200" />
                    <div className={`h-3 ${w} animate-pulse rounded bg-zinc-100`} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {creditLines.length > 0 && (
          <div className="mt-3 flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Songwriters</p>
            {creditLines.map((line) => (
              <p key={line.label} className="text-sm text-slate-600">
                <span className="font-medium">{line.label}:</span>{" "}
                {line.groups.map((g, i) => <Fragment key={i}>{i > 0 && " · "}<CreditLinks credits={g} /></Fragment>)}
              </p>
            ))}
          </div>
        )}
      </div>

      {(recordingArtists.length > 0 || song.year_written) && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          {song.year_written && (
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-700">Written:</span> {formatYear(song.year_written, song.year_written_precision)}
            </p>
          )}
          {recordingArtists.length > 0 && (
            <>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recordings</h2>
              <div className="flex flex-wrap gap-2">
                {recordingArtists.map((a: any, i: number) => a.name === UNKNOWN_RECORDING_ARTIST ? (
                  <span key={i} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{a.name}</span>
                ) : (
                  <Link prefetch={false}
                    key={i}
                    href={browsePath("artist", a.slug ?? a.name)}
                    className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 hover:bg-amber-100 hover:text-amber-800"
                  >
                    {a.name}
                    {a.year && <span className="text-slate-400">{a.year}</span>}
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      <SongMelodies title="Other tunes" items={melodies?.other_melodies ?? []} />
      <SongMelodies title="Also sung to this tune" items={melodies?.same_tune ?? []} />

      {(() => {
        type ArtistEmbed = { name: string; year: number | null; videoId: string | null; trackId: string | null };

        const artistEmbeds: ArtistEmbed[] = recordingArtists
          .map((a) => {
            const videoId = youTubeVideoId(a.youtube_url);
            const trackId = a.spotify_url?.split("/track/")[1]?.split("?")[0] ?? null;
            if (!videoId && !trackId) return null;
            return { name: a.name, year: a.year, videoId, trackId };
          })
          .filter(Boolean) as ArtistEmbed[];

        if (artistEmbeds.length === 0) return null;

        const showLabel = artistEmbeds.length > 1;

        return (
          <div className="space-y-4">
            {artistEmbeds.map((e, i) => (
              <div key={i} className="space-y-2">
                {showLabel && (
                  <p className="px-1 text-sm font-medium text-slate-500">
                    {e.name}{e.year && <span className="ml-2 font-normal text-slate-400">{e.year}</span>}
                  </p>
                )}
                {e.videoId && <YouTubeEmbed videoId={e.videoId} title={song.title} />}
                {e.trackId && <SpotifyEmbed trackId={e.trackId} title={song.title} />}
              </div>
            ))}
          </div>
        );
      })()}

      {(() => {
        const text = (song as any).texts;
        const tabs = wordsTabs(text?.text_versions);
        if (!tabs.length) return null;
        const settings = text.songs?.[0]?.count ?? 1;
        return (
          <TextWords
            tabs={tabs}
            links={lyricsLinks}
            note={<>The words of <Link prefetch={false} href={browsePath("text", text.slug)} className="font-medium text-amber-700 hover:underline">{text.title}</Link>{settings > 1 ? `, sung to ${settings} melodies` : ""}. A setting may repeat or leave out some lines.</>}
          />
        );
      })()}

      {!wordsShown && (song.first_line || song.hook || lyricsLinks) && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lyrics</h2>
          {song.first_line && (
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-500">Opens: </span>
              <em>{song.first_line}</em>
            </p>
          )}
          {song.hook && (
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-500">Hook: </span>
              <em>{song.hook}</em>
            </p>
          )}
          {lyricsLinks}
        </section>
      )}

      {(tonalityPills.length > 0 || meterPills.length > 0 || song.vibe || scoreSite || modeRows.length > 0) && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Musical properties</h2>
          {tonalityPills.length > 0 && <TagRow label="Tonality" tags={tonalityPills} />}
          {meterPills.length > 0 && <TagRow label="Meter" tags={meterPills} />}
          {song.vibe && <TagRow label="Vibe" tags={[song.vibe]} />}
          {modeRows.map((m) => <TagRow key={m.label} label={m.label} tags={m.tags} />)}
          {scoreSite && (
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-500">Score: </span>
              <a href={song.score_url} target="_blank" rel="noopener noreferrer" className="text-amber-700 hover:underline">
                {scoreSite} ↗
              </a>
            </p>
          )}
        </section>
      )}

      {tagLists.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tags</h2>
          {tagLists.map((t) => <TagRow key={t.label} label={t.label} tags={t.tags} />)}
        </section>
      )}

      {song.notes && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Notes</h2>
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{song.notes}</p>
        </section>
      )}

      {failed ? null : !viewerLoaded ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-100" />
        </div>
      ) : isLoggedIn ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jammers</h2>
          {songUsersLoading ? (
            <div className="space-y-2">
              <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-100" />
            </div>
          ) : songUsers && (songUsers.lead.length > 0 || songUsers.support.length > 0 || songUsers.learn.length > 0) ? (
            <div className="space-y-2">
              {songUsers.lead.length > 0 && <JammerRow level="lead" label="Lead" jammers={songUsers.lead} />}
              {songUsers.support.length > 0 && <JammerRow level="support" label="Support" jammers={songUsers.support} />}
              {songUsers.learn.length > 0 && <JammerRow level="learn" label="Learning" jammers={songUsers.learn} />}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No jammers have added this song yet.</p>
          )}
        </section>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-semibold text-zinc-900">
            {popularity
              ? `${popularity} ${popularity === 1 ? "jammer knows" : "jammers know"} this song`
              : "Find jammers who know this song"}
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            {popularity !== 0 ? "Sign up to see who — and find your next jam." : "Sign up and be the first to add it."}
          </p>
          <Link
            href={`/auth?next=${encodeURIComponent(pathname)}`}
            className="mt-4 inline-block text-sm font-medium text-amber-600 hover:text-amber-500"
          >
            Sign in →
          </Link>
        </div>
      )}

      {failed ? null : !viewerLoaded ? (
        <div className="h-10 w-32 animate-pulse rounded-xl bg-zinc-100" />
      ) : (
      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <RepertoireButton songId={song.id} initialConfidence={confidence} singingVoice={singingVoice} onConfidenceChange={handleConfidenceChange} knownTune={knownTuneHint(melodies, confidence)}>
            {confidence && <MyKeySelect value={myKey} tonality={song.tonality} onChange={handleKeyChange} size="md" />}
            {confidence && (
              <AddToSetPanel
                songId={song.id}
                sets={userSets}
                inSets={songInSets}
                onOpen={loadSetData}
                onAdded={(setId) => setSongInSets((prev) => new Set([...prev, setId]))}
                onSetCreated={(s) => setUserSets((prev) => [s, ...(prev ?? [])])}
              />
            )}
            {confidence && (
              <ChordChartSlot
                songId={song.id}
                url={song.chord_chart_url}
                score={song.score_url}
                canAdd={isLoggedIn}
                size="md"
                onAdded={handleChartAdded}
              />
            )}
          </RepertoireButton>
          {!confidence && (
            <ChordChartSlot
              songId={song.id}
              url={song.chord_chart_url}
              score={song.score_url}
              canAdd={isLoggedIn}
              size="md"
              onAdded={handleChartAdded}
            />
          )}
        </div>
        <Link href={confidence ? "/repertoire" : "/search"}
          className="mt-2 text-center text-sm text-slate-500 hover:text-slate-700 sm:mt-0 sm:text-left">
          {confidence ? "← Back to repertoire" : "← Back to search"}
        </Link>
      </div>
      )}

      {confidence && userId && (
        <div className="border-t border-slate-100 pt-4 text-center sm:text-left">
          {confirmingRemove ? (
            <div className="inline-flex flex-col items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:items-start">
              <p className="text-sm text-red-700">
                Remove &ldquo;{song.title}&rdquo; from your repertoire? Your key and notes for it will be deleted.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRemoveFromRepertoire}
                  disabled={removing}
                  className="rounded-full bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50 transition-colors"
                >
                  {removing ? "Removing…" : "Remove"}
                </button>
                <button onClick={() => setConfirmingRemove(false)} className="text-sm text-slate-500 hover:text-slate-700">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmingRemove(true)}
              className="rounded-full border border-zinc-200 px-2 py-1 text-xs text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500 transition-colors"
            >
              Remove from my repertoire
            </button>
          )}
        </div>
      )}

      {viewerLoaded && (
        <div className="text-center sm:text-left">
          <ReportSongButton songId={song.id} hasChart={!!song.chord_chart_url} isLoggedIn={isLoggedIn} signInHref={`/auth?next=${encodeURIComponent(pathname)}`} />
        </div>
      )}
    </div>
  );
}
