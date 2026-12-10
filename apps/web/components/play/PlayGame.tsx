"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  PLAY_ERAS,
  PLAY_PLACE,
  PLAY_SOURCES,
  PLAY_WANTS,
  buildPlayDeck,
  parentEraIndex,
  parsePlayResult,
  playRepertoireRows,
  pickPlayGrow,
  pickPlayRiddles,
  summarisePlay,
  type PlayAnswer,
  type PlayCard,
  type PlayResult,
  type PlayRiddle,
} from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";

type Step = "era" | "sources" | "wants" | "open" | "cards" | "riddles" | "book";

type State = {
  step: Step;
  era: number | null;
  sources: string[];
  wants: string[];
  open: boolean | null;
  deck: PlayCard[];
  i: number;
  answers: Record<string, PlayAnswer>;
  riddles: PlayRiddle[];
  r: number;
  picked: string | null;
  right: number;
};

const fresh = (): State => ({ step: "era", era: null, sources: [], wants: [], open: null, deck: [], i: 0, answers: {}, riddles: [], r: 0, picked: null, right: 0 });

const STORAGE_KEY = "singjam.play";

const chip = "min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 aria-pressed:border-amber-400 aria-pressed:bg-amber-400 aria-pressed:text-slate-900";
const primary = "inline-flex min-h-11 items-center rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-400 disabled:opacity-40";
const ghost = "inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10";

function Progress({ label, at, of }: { label: string; at: number; of: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: Math.min(of, 14) }, (_, k) => (
          <i key={k} className={`h-1 w-3 rounded-full sm:w-5 ${k < Math.ceil((at / of) * Math.min(of, 14)) ? "bg-amber-400" : "bg-white/20"}`} />
        ))}
      </span>
    </div>
  );
}

type Saved = { added: number; already: number };

type PlaySet = { name: string; deck: PlayCard[] };

const freshFor = (set?: PlaySet): State => (set ? { ...fresh(), step: "cards", deck: set.deck } : fresh());

export default function PlayGame({ titles, ids, set }: { titles: Record<string, string>; ids: Record<string, string>; set?: PlaySet }) {
  const [s, setS] = useState<State>(() => freshFor(set));
  const pathname = usePathname();
  const [userId, setUserId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const available = useMemo(() => new Set(Object.keys(titles)), [titles]);
  const title = (slug: string) => titles[slug] ?? slug;

  useEffect(() => {
    if (started.current) heading.current?.focus({ preventScroll: true });
    started.current = true;
  }, [s.step, s.i, s.r]);

  const save = async (result: PlayResult, uid: string) => {
    setSaving(true);
    setSaveError(false);
    const rows = playRepertoireRows(result, ids, uid, new Date().toISOString());
    // Songs already in the repertoire keep the role they have.
    const { data, error } = rows.length
      ? await supabaseBrowser().from("user_songs").upsert(rows, { onConflict: "user_id,song_id", ignoreDuplicates: true }).select("song_id")
      : { data: [], error: null };
    setSaving(false);
    if (error) {
      setSaveError(true);
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...result, savedAt: new Date().toISOString() }));
    const added = data?.length ?? 0;
    setSaved({ added, already: rows.length - added });
  };

  useEffect(() => {
    supabaseBrowser().auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id ?? null;
      setUserId(uid);
      const pending = parsePlayResult(localStorage.getItem(STORAGE_KEY));
      if (uid && pending && !pending.savedAt && pending.known.length) save(pending, uid);
    });
  }, []);

  const currentResult = (): PlayResult => ({
    era: s.era,
    sources: s.sources,
    wants: s.wants,
    open: s.open,
    known: s.deck.filter((c) => s.answers[c.slug] === "love" || s.answers[c.slug] === "know").map((c) => ({ slug: c.slug, answer: s.answers[c.slug] })),
    at: new Date().toISOString(),
  });

  const keepForSignIn = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(currentResult()));

  const update = (patch: Partial<State>) => setS((prev) => ({ ...prev, ...patch }));
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const startCards = (open: boolean) => {
    const deck = buildPlayDeck(s.era ?? PLAY_ERAS[0].year, s.sources, available);
    update({ open, deck, riddles: pickPlayRiddles(s.sources, available), i: 0, step: "cards" });
  };

  const answer = (a: PlayAnswer) => {
    const answers = { ...s.answers, [s.deck[s.i].slug]: a };
    const i = s.i + 1;
    update({ answers, i: Math.min(i, s.deck.length - 1), step: i >= s.deck.length ? (set ? "book" : "riddles") : "cards" });
  };

  const savedNote = saved && (
    <p className="rounded-xl bg-white/10 px-4 py-3 text-sm text-white" role="status">
      {saved.added ? `Your songbook is saved: ${saved.added} song${saved.added === 1 ? " is" : "s are"} now in your repertoire.` : "Your songbook is saved."}
      {saved.already ? ` ${saved.already} ${saved.already === 1 ? "was" : "were"} there already.` : ""}{" "}
      <Link href="/repertoire" className="font-semibold text-amber-400 hover:underline">See your repertoire</Link>
    </p>
  );

  const h = "text-2xl font-bold leading-tight text-white outline-none sm:text-3xl";
  const hint = "text-sm text-slate-300";

  let body: React.ReactNode;
  if (s.step === "era") {
    body = (
      <>
        <Progress label="Round 1 · About you" at={1} of={4} />
        <h2 ref={heading} tabIndex={-1} className={h}>When were you about 14?</h2>
        <p className={hint}>That's when songs stick hardest. We'll start with yours.</p>
        <div className="flex flex-wrap gap-2">
          {PLAY_ERAS.map((e) => (
            <button key={e.year} type="button" aria-pressed={s.era === e.year} className={chip} onClick={() => update({ era: e.year, step: "sources" })}>{e.name}</button>
          ))}
        </div>
      </>
    );
  } else if (s.step === "sources") {
    body = (
      <>
        <Progress label="Round 1 · About you" at={2} of={4} />
        <h2 ref={heading} tabIndex={-1} className={h}>Where do your songs come from?</h2>
        <p className={hint}>Pick as many as you like.</p>
        <div className="flex flex-wrap gap-2">
          {PLAY_SOURCES.map((src) => (
            <button key={src.id} type="button" aria-pressed={s.sources.includes(src.id)} className={chip} onClick={() => update({ sources: toggle(s.sources, src.id) })}>{src.name}</button>
          ))}
        </div>
        <div><button type="button" className={primary} disabled={!s.sources.length} onClick={() => update({ step: "wants" })}>Next</button></div>
      </>
    );
  } else if (s.step === "wants") {
    body = (
      <>
        <Progress label="Round 1 · About you" at={3} of={4} />
        <h2 ref={heading} tabIndex={-1} className={h}>What would you love more of?</h2>
        <p className={hint}>Pick any, or skip.</p>
        <div className="flex flex-wrap gap-2">
          {PLAY_WANTS.map((w) => (
            <button key={w.id} type="button" aria-pressed={s.wants.includes(w.id)} className={chip} onClick={() => update({ wants: toggle(s.wants, w.id) })}>{w.name}</button>
          ))}
        </div>
        <div><button type="button" className={primary} onClick={() => update({ step: "open" })}>{s.wants.length ? "Next" : "Skip"}</button></div>
      </>
    );
  } else if (s.step === "open") {
    body = (
      <>
        <Progress label="Round 1 · About you" at={4} of={4} />
        <h2 ref={heading} tabIndex={-1} className={h}>Curious about songs from other traditions?</h2>
        <p className={hint}>Faith songs like nigunim, ilahis and spirituals, and cultural ones like Irish and folk songs.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip} onClick={() => startCards(true)}>Yes, show me</button>
          <button type="button" className={chip} onClick={() => startCards(false)}>My own first</button>
        </div>
      </>
    );
  } else if (s.step === "cards") {
    const card = s.deck[s.i];
    const known = Object.values(s.answers).filter((v) => v !== "new").length;
    body = (
      <>
        <Progress label={set ? set.name : "Round 2 · Know it?"} at={s.i + 1} of={s.deck.length} />
        <h2 ref={heading} tabIndex={-1} className={h}>{set ? "Did you know this one before?" : "Know it?"}</h2>
        <div key={card.slug} className="grid min-h-36 content-center gap-1 rounded-2xl bg-white p-5 text-zinc-900">
          <span className="text-xs font-semibold text-amber-700">{set ? `From ${set.name}` : `From ${PLAY_PLACE[card.from]}`}</span>
          <span className="text-2xl font-bold leading-tight">{title(card.slug)}</span>
          <span className="text-zinc-500">{card.label}</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button type="button" className="min-h-12 rounded-xl bg-amber-400 font-semibold text-slate-900 hover:bg-amber-300" onClick={() => answer("love")}>Love it</button>
          <button type="button" className="min-h-12 rounded-xl bg-white/10 font-semibold text-white hover:bg-white/20" onClick={() => answer("know")}>Know it</button>
          <button type="button" className="min-h-12 rounded-xl bg-white/10 font-semibold text-white hover:bg-white/20" onClick={() => answer("new")}>New to me</button>
        </div>
        <p className={hint}>Knowing counts, even if it's not your kind of song · {s.i + 1} of {s.deck.length} · {known} known so far</p>
        {set && s.i > 0 && <div><button type="button" className={ghost} onClick={() => update({ step: "book" })}>Done — show my songbook</button></div>}
      </>
    );
  } else if (s.step === "riddles") {
    const r = s.riddles[s.r];
    const options = [r.answer, ...r.others].sort((a, b) => title(a).localeCompare(title(b)));
    const last = s.r >= s.riddles.length - 1;
    body = (
      <>
        <Progress label="Round 3 · Name that song" at={s.r + 1} of={s.riddles.length} />
        <h2 ref={heading} tabIndex={-1} className={h}>{r.clue}</h2>
        <p className={hint}>A clue in plain words, not a lyric. Which song is it about?</p>
        <div className="grid gap-2">
          {options.map((o) => {
            const state = !s.picked ? "" : o === r.answer ? "bg-amber-400 text-slate-900" : o === s.picked ? "line-through opacity-50" : "opacity-70";
            return (
              <button key={o} type="button" disabled={!!s.picked} className={`min-h-12 rounded-xl bg-white/10 px-4 py-3 text-left font-semibold text-white enabled:hover:bg-white/20 ${state}`} onClick={() => update({ picked: o, right: s.right + (o === r.answer ? 1 : 0) })}>
                {title(o)}
              </button>
            );
          })}
        </div>
        {s.picked ? (
          <>
            <p className={hint}>{s.picked === r.answer ? "That's the one." : `It's ${title(r.answer)}.`} A song from {PLAY_PLACE[r.source]}.</p>
            <div><button type="button" className={primary} onClick={() => update(last ? { step: "book", picked: null } : { r: s.r + 1, picked: null })}>{last ? "See my songbook" : "Next riddle"}</button></div>
          </>
        ) : (
          <div><button type="button" className={ghost} onClick={() => update({ picked: "__skip__" })}>Don't know</button></div>
        )}
      </>
    );
  } else {
    const sum = summarisePlay(s.deck, s.answers);
    const eraIndex = Math.max(0, PLAY_ERAS.findIndex((e) => e.year === s.era));
    const parent = parentEraIndex(eraIndex);
    const grow = pickPlayGrow({ open: !!s.open, spirit: s.wants.includes("spirit"), sources: s.sources, deck: s.deck, available });
    const knownCards = s.deck.filter((c) => s.answers[c.slug] === "love" || s.answers[c.slug] === "know");
    const newCards = s.deck.filter((c) => s.answers[c.slug] === "new");
    body = (
      <>
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Your songbook</span>
        <div className="grid gap-4 rounded-2xl bg-white p-5 text-zinc-900 sm:p-6">
          <h2 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none sm:text-4xl">
            {set
              ? `You already knew ${sum.total} of ${Object.keys(s.answers).length}`
              : sum.total ? `You know ${sum.total} song${sum.total === 1 ? "" : "s"}` : "Every songbook starts somewhere"}
          </h2>
          {sum.total > 0 && <p className="text-zinc-500">{sum.love} you love · {sum.know} you know</p>}
          {!set && sum.places.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {sum.places.map(([p, n]) => (
                <span key={p} className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-900">{PLAY_PLACE[p]} · {n}</span>
              ))}
            </div>
          )}
          {!set && <p className="text-sm text-zinc-500">
            Your years: the {PLAY_ERAS[eraIndex].name}
            {parent !== eraIndex ? ` · your parents': the ${PLAY_ERAS[parent].name}` : ""} · named {s.right} of {s.riddles.length} from clues
          </p>}
          {knownCards.length > 0 && (
            <ul className="grid gap-1 text-sm">
              {knownCards.map((c) => (
                <li key={c.slug}>
                  <Link href={`/songs/${c.slug}`} className="font-medium text-zinc-900 hover:text-amber-700 hover:underline">{title(c.slug)}</Link>
                  {c.label && <span className="text-zinc-500"> · {c.label}</span>}
                </li>
              ))}
            </ul>
          )}
          {set && newCards.length > 0 && (
            <div className="grid gap-2 border-t border-zinc-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">New to you</h3>
              <p className="text-sm text-zinc-500">Learn these and you'll know the whole set next time.</p>
              <ul className="grid gap-1 text-sm">
                {newCards.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/songs/${c.slug}`} className="font-medium text-zinc-900 hover:text-amber-700 hover:underline">{title(c.slug)}</Link>
                    {c.label && <span className="text-zinc-500"> · {c.label}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!set && grow.length > 0 && (
            <div className="grid gap-2 border-t border-zinc-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Something new to try</h3>
              <p className="text-sm text-zinc-500">{s.open ? "From traditions you didn't pick, since you said you're curious." : "More like the songs you picked."}</p>
              <ul className="grid gap-2">
                {grow.map((g) => (
                  <li key={g.slug} className="text-sm">
                    <Link href={`/songs/${g.slug}`} className="font-semibold text-zinc-900 hover:text-amber-700 hover:underline">{title(g.slug)}</Link>
                    <span className="text-zinc-500"> · {g.label}</span>
                    {g.why && <span className="block text-zinc-500">{g.why}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {savedNote ?? <p className={hint}>Save it free to come back to it, watch it grow and see which songs you'd know at a sing near you.</p>}
        {saveError && <p className="text-sm text-red-300" role="alert">Your songbook didn't save. Try again in a moment.</p>}
        <div className="flex flex-wrap gap-2">
          {saved ? null : userId ? (
            <button type="button" className={primary} disabled={saving} onClick={() => save(currentResult(), userId)}>{saving ? "Saving…" : "Save my songbook"}</button>
          ) : (
            <Link href={`/auth?mode=signup&next=${encodeURIComponent(pathname)}`} className={primary} onClick={keepForSignIn}>Save my songbook</Link>
          )}
          <Link href="/jams" className={ghost}>Find a sing near me</Link>
          {set ? (
            <Link href="/play" className={ghost}>Play the song game</Link>
          ) : (
            <button type="button" className={ghost} onClick={() => { setSaved(null); setS(fresh()); }}>Play again</button>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-900 px-5 py-8 sm:px-10 sm:py-12">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/20 via-transparent to-transparent" />
      <div className="relative grid max-w-2xl gap-5">
        <p className="text-sm font-semibold text-amber-400">{set ? "Which of these did you already know?" : "How do you know the songs you know?"}</p>
        {s.step === (set ? "cards" : "era") && s.i === 0 && savedNote}
        {s.step === (set ? "cards" : "era") && s.i === 0 && saveError && <p className="text-sm text-red-300" role="alert">Your songbook didn't save. Play again and tap Save at the end.</p>}
        {body}
      </div>
    </div>
  );
}
