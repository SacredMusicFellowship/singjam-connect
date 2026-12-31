"use client";

import { useState } from "react";
import Link from "next/link";
import { formatSourceRef, needsCredit, TEXT_KINDS, TEXT_LANGUAGES, TEXT_LICENSES, TEXT_VERSION_KINDS, type CatalogSuggestion, type TextLicense, type TextVersion } from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { refreshAfterSave } from "@/lib/requestCatalogueRefresh";
import { CreditsEditor, Section, TagsEditor, Unsaved, useCatalogSave, YearPrecisionField, type Credit, type Person } from "@/components/catalog/CatalogBits";
import { CatalogEditorHeader, CatalogReviewProvider, useSaveAll, useUnsaved } from "@/components/catalog/CatalogEditorHeader";
import { personIdFor, syncTags } from "@/components/catalog/catalogWrites";
import ScriptureSourceForm from "@/components/catalog/ScriptureSourceForm";

type Source = { id: string; corpus: string; book: string | null; chapter_start: number | null; verse_start: number | null; chapter_end: number | null; verse_end: number | null; citation: string | null; relation: string };
export type TextEditorProps = {
  slug: string;
  text: { id: string; title: string; first_line: string | null; kind: string | null; year: number | null; year_precision: string; notes: string | null };
  titles: { id: string; title: string; kind: string }[];
  credits: Credit[];
  sources: Source[];
  versions: (TextVersion & { id: string })[];
  tagIds: string[];
  tagOptions: { id: string; name: string; type: string }[];
  people: Person[];
  songs: { slug: string | null; id: string; title: string; tune: string | null }[];
};

const n = (v: string) => (v.trim() ? parseInt(v, 10) : null);
const TITLE_KINDS = ["original", "transliteration", "translation", "alternate"];
type Pending = { name: string; role: string };

export default function TextEditor(props: TextEditorProps) {
  return (
    <CatalogReviewProvider kind="text" id={props.text.id}>
      <TextEditorBody {...props} />
    </CatalogReviewProvider>
  );
}

function TextEditorBody(props: TextEditorProps) {
  const { text } = props;
  const db = supabaseBrowser();
  const saved = { title: text.title, first_line: text.first_line ?? "", kind: text.kind ?? "", year: text.year?.toString() ?? "", year_precision: text.year_precision ?? "exact", notes: text.notes ?? "" };
  const [details, setDetails] = useState(saved);
  const [newTitle, setNewTitle] = useState({ title: "", kind: "transliteration" });
  const [pendingTitles, setPendingTitles] = useState<{ title: string; kind: string }[]>([]);
  const [pendingCredits, setPendingCredits] = useState<Pending[]>([]);
  const { status, run } = useCatalogSave();
  const { ctx, dirty, saveAll, Provider } = useSaveAll();
  const original = pendingTitles.find((t) => t.kind === "original")?.title ?? props.titles.find((t) => t.kind === "original")?.title ?? null;
  const authors = [...props.credits.filter((c) => c.role === "author").map((c) => c.name), ...pendingCredits.map((c) => c.name)];

  const detailsDirty = JSON.stringify(details) !== JSON.stringify(saved);
  const titles = [...pendingTitles, ...(newTitle.title.trim() ? [{ title: newTitle.title.trim(), kind: newTitle.kind }] : [])];

  async function saveDetails() {
    const { error } = await db.from("texts").update({ title: details.title.trim(), first_line: details.first_line.trim() || null, kind: details.kind || null, year: n(details.year), year_precision: details.year_precision, notes: details.notes.trim() || null }).eq("id", text.id);
    if (error) throw error;
  }
  async function saveTitles() {
    for (const t of titles) {
      // A text has one title in its own script: a new one replaces it.
      if (t.kind === "original") {
        const { error } = await db.from("text_titles").delete().eq("text_id", text.id).eq("kind", "original");
        if (error) throw error;
      }
      const { error } = await db.from("text_titles").insert({ text_id: text.id, title: t.title, kind: t.kind });
      if (error) throw error;
    }
    setPendingTitles([]);
    setNewTitle((t) => ({ ...t, title: "" }));
  }
  async function saveCredits() {
    for (const c of pendingCredits) {
      const person_id = await personIdFor(c.name, props.people);
      const { error } = await db.from("text_credits").insert({ text_id: text.id, person_id, role: c.role });
      if (error) throw error;
    }
    setPendingCredits([]);
  }

  function apply(accepted: CatalogSuggestion[]) {
    for (const s of accepted) {
      if (s.field === "original_title") setPendingTitles((ts) => [...ts.filter((t) => t.kind !== "original"), { title: String(s.value), kind: "original" }]);
      else if (s.field === "authors" && Array.isArray(s.value)) {
        const fresh = s.value.filter((name) => !authors.some((a) => a.toLowerCase() === name.toLowerCase()));
        setPendingCredits((cs) => [...cs, ...fresh.map((name) => ({ name, role: "author" }))]);
      } else if (s.field === "year") setDetails((d) => ({ ...d, year: String(s.value) }));
      else if (s.field === "first_line" || s.field === "kind" || s.field === "notes") setDetails((d) => ({ ...d, [s.field]: String(s.value) }));
    }
  }

  return (
    <Provider value={ctx}>
      <Unsaved name="details" save={detailsDirty ? saveDetails : null} />
      <Unsaved name="titles" save={titles.length ? saveTitles : null} />
      <Unsaved name="credits" save={pendingCredits.length ? saveCredits : null} />
      <div className="space-y-5">
        <CatalogEditorHeader
          section="Texts"
          sectionHref="/song-editor/texts"
          title={text.title}
          viewHref={props.slug ? `/texts/${props.slug}` : null}
          dirty={dirty}
          onSave={() => void run(saveAll)}
          status={status}
          review={{
            kind: "text",
            id: text.id,
            current: { original_title: original, first_line: details.first_line || null, year: n(details.year), kind: details.kind || null, authors, notes: details.notes || null },
            onApply: apply,
          }}
        />

        <Section title="Details">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-600">Title<input id="text-title" value={details.title} onChange={(e) => setDetails({ ...details, title: e.target.value })} className="input mt-1" /></label>
            <label className="text-sm text-slate-600">Kind
              <select id="text-kind" value={details.kind} onChange={(e) => setDetails({ ...details, kind: e.target.value })} className="input mt-1">
                <option value="">None</option>{TEXT_KINDS.map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-600">Year written<input id="text-year" value={details.year} onChange={(e) => setDetails({ ...details, year: e.target.value })} inputMode="numeric" placeholder="1719" className="input mt-1" /></label>
            <YearPrecisionField id="text-year-precision" value={details.year_precision} onChange={(year_precision) => setDetails({ ...details, year_precision })} />
            <label className="text-sm text-slate-600 sm:col-span-2">First line<input id="text-first-line" value={details.first_line} onChange={(e) => setDetails({ ...details, first_line: e.target.value })} dir="auto" className="input mt-1" /></label>
            <label className="text-sm text-slate-600 sm:col-span-2">Notes<textarea id="text-notes" value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} rows={3} className="input mt-1" /></label>
          </div>
        </Section>

        <Section title="Words">
          <p className="text-sm text-slate-500">Only words that are free to share: public domain, or a free licence with its source named. They show on the text&apos;s page and on every song that sets it.</p>
          {props.versions.map((v) => <WordsForm key={v.id} version={v} persist={(row) => saveWords(db, text.id, row, v.id)} onSave={(row) => run(() => saveWords(db, text.id, row, v.id))} onRemove={() => run(() => saveWords(db, text.id, null, v.id))} />)}
          <WordsForm key={props.versions.length} persist={(row) => saveWords(db, text.id, row)} onSave={(row) => run(() => saveWords(db, text.id, row))} />
        </Section>

        <Section title="Other titles">
          <div className="flex flex-wrap gap-1.5">
            {props.titles.length === 0 && pendingTitles.length === 0 && <span className="text-sm text-slate-400">None yet</span>}
            {props.titles.map((t) => (
              <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-sm text-slate-700">
                <span dir="auto">{t.title}</span> <span className="text-slate-400">{t.kind}</span>
                <button type="button" aria-label={`Remove ${t.title}`} onClick={() => run(() => db.from("text_titles").delete().eq("id", t.id))} className="text-slate-400 hover:text-red-600">✕</button>
              </span>
            ))}
            {pendingTitles.map((t) => (
              <span key={`${t.kind}-${t.title}`} className="inline-flex items-center gap-1 rounded-full border border-dashed border-amber-400 px-2.5 py-0.5 text-sm text-slate-700">
                <span dir="auto">{t.title}</span> <span className="text-slate-400">{t.kind} · not saved yet</span>
                <button type="button" aria-label={`Drop ${t.title}`} onClick={() => setPendingTitles((ts) => ts.filter((x) => x !== t))} className="text-slate-400 hover:text-red-600">✕</button>
              </span>
            ))}
          </div>
          <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!newTitle.title.trim()) return; void run(saveTitles); }}>
            <input id="text-new-title" aria-label="New title" value={newTitle.title} onChange={(e) => setNewTitle({ ...newTitle, title: e.target.value })} dir="auto" placeholder={newTitle.kind === "original" ? "לכה דודי" : "L'cha Dodi"} className="input max-w-xs" />
            <select aria-label="New title kind" value={newTitle.kind} onChange={(e) => setNewTitle({ ...newTitle, kind: e.target.value })} className="input w-auto">
              {TITLE_KINDS.map((k) => <option key={k} value={k}>{k === "original" ? "original script" : k}</option>)}
            </select>
            <button type="submit" className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50">Add</button>
          </form>
        </Section>

        <Section title="Writers">
          <CreditsEditor
            credits={props.credits}
            pending={pendingCredits}
            onDropPending={(c) => setPendingCredits((cs) => cs.filter((x) => x !== c))}
            roles={["author", "translator", "adapter"]}
            people={props.people}
            onAdd={(name, role) => run(async () => {
              const person_id = await personIdFor(name, props.people);
              const { error } = await db.from("text_credits").insert({ text_id: text.id, person_id, role });
              if (error) throw error;
            })}
            onRemove={(c) => run(() => db.from("text_credits").delete().eq("text_id", text.id).eq("person_id", c.person_id).eq("role", c.role))}
          />
        </Section>

        <Section title="Tags">
          <TagsEditor label="Language, community, culture, occasion" options={props.tagOptions} selected={props.tagIds} onChange={(ids) => run(() => syncTags("text_tags", "text_id", text.id, props.tagIds, ids))} />
        </Section>

        <Section title="Sources">
          <ul className="space-y-1">
            {props.sources.length === 0 && <li className="text-sm text-slate-400">None yet</li>}
            {props.sources.map((s) => (
              <li key={s.id} className="flex items-center gap-2 text-sm text-slate-700">
                {formatSourceRef({ ...s, relation: "quoted" })} <span className="text-slate-400">{s.relation}</span>
                <button type="button" aria-label="Remove source" onClick={() => run(() => db.from("text_sources").delete().eq("id", s.id))} className="text-slate-400 hover:text-red-600">✕</button>
              </li>
            ))}
          </ul>
          <ScriptureSourceForm onAdd={({ prayers: _shown, ...source }) => run(() => db.from("text_sources").insert({ text_id: text.id, ...source }))} />
        </Section>

        <Section title="Songs with this text">
          <ul className="space-y-1">
            {props.songs.length === 0 && <li className="text-sm text-slate-400">No songs yet. Link one from the song editor.</li>}
            {props.songs.map((s) => (
              <li key={s.id} className="text-sm">
                <Link prefetch={false} href={`/song-editor/songs/${s.slug ?? s.id}`} className="text-slate-700 hover:underline">{s.title}</Link>
                <span className="text-slate-400"> · {s.tune ?? "no tune linked"}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </Provider>
  );
}

type WordsRow = Omit<TextVersion, "id">;
const EMPTY: WordsRow = { kind: "original", language: "en", body: "", license: "public_domain", source: null, source_url: null };

// The public pages are cached, so a change to the words clears them.
async function saveWords(db: ReturnType<typeof supabaseBrowser>, textId: string, row: WordsRow | null, id?: string) {
  const res = row === null
    ? await db.from("text_versions").delete().eq("id", id!)
    : id
      ? await db.from("text_versions").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id)
      : await db.from("text_versions").insert({ ...row, text_id: textId });
  if (res.error) throw res.error;
  await refreshAfterSave();
}

// One version of the words, or a new one. Verses are separated by a blank line.
function WordsForm({ version, persist, onSave, onRemove }: { version?: TextVersion & { id: string }; persist: (row: WordsRow) => Promise<void>; onSave: (row: WordsRow) => void; onRemove?: () => void }) {
  const [row, setRow] = useState<WordsRow>(version ? { kind: version.kind, language: version.language, body: version.body, license: version.license, source: version.source, source_url: version.source_url } : EMPTY);
  const [open, setOpen] = useState(!!version);
  const set = (patch: Partial<WordsRow>) => setRow((r) => ({ ...r, ...patch }));
  const missingCredit = needsCredit(row.license as TextLicense) && !row.source?.trim();
  const before = version ? { kind: version.kind, language: version.language, body: version.body, license: version.license, source: version.source, source_url: version.source_url } : EMPTY;
  const changed = open && !!row.body.trim() && !missingCredit && JSON.stringify(row) !== JSON.stringify(before);
  useUnsaved(`words-${version?.id ?? "new"}`, changed ? () => persist({ ...row, body: row.body.trim() }) : null);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50">Add words</button>;
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-sm text-slate-600">Version
          <select value={row.kind} onChange={(e) => set({ kind: e.target.value as WordsRow["kind"] })} className="input mt-1">
            {TEXT_VERSION_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-600">Language
          <select value={row.language} onChange={(e) => set({ language: e.target.value })} className="input mt-1">
            {Object.entries(TEXT_LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-600">Terms
          <select value={row.license} onChange={(e) => set({ license: e.target.value as TextLicense })} className="input mt-1">
            {Object.entries(TEXT_LICENSES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-600 sm:col-span-2">Source{needsCredit(row.license as TextLicense) ? " (required for this licence)" : ""}
          <input value={row.source ?? ""} onChange={(e) => set({ source: e.target.value || null })} placeholder="The Metsudah Siddur (1981), via Sefaria" className="input mt-1" />
        </label>
        <label className="text-sm text-slate-600">Source link
          <input value={row.source_url ?? ""} onChange={(e) => set({ source_url: e.target.value || null })} inputMode="url" placeholder="https://" className="input mt-1" />
        </label>
      </div>
      <label className="block text-sm text-slate-600">Words (a blank line between verses)
        <textarea value={row.body} onChange={(e) => set({ body: e.target.value })} rows={8} dir="auto" className="input mt-1 font-normal" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!row.body.trim() || missingCredit} onClick={() => onSave({ ...row, body: row.body.trim() })} className="rounded-full bg-amber-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-50">
          {version ? "Save words" : "Add words"}
        </button>
        {onRemove ? (
          <button type="button" onClick={onRemove} className="rounded-full border border-slate-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50">Remove</button>
        ) : (
          <button type="button" onClick={() => { setOpen(false); setRow(EMPTY); }} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50">Cancel</button>
        )}
      </div>
    </div>
  );
}
