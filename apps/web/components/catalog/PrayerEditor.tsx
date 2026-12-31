"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { prayerFamily, prayerTree, TRADITION_LABEL, type CatalogSuggestion, type Prayer } from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { refreshAfterSave } from "@/lib/requestCatalogueRefresh";
import { Section, Unsaved, useCatalogSave } from "@/components/catalog/CatalogBits";
import { CatalogEditorHeader, CatalogReviewProvider, useSaveAll } from "@/components/catalog/CatalogEditorHeader";

function ParentSelect({ id, prayers, tradition, value, exclude, onChange }: {
  id: string; prayers: Prayer[]; tradition: Prayer["tradition"]; value: string; exclude: Set<string>; onChange: (v: string) => void;
}) {
  return (
    <label className="text-sm text-slate-600">Part of
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input mt-1">
        <option value="">Nothing: a group of its own</option>
        {prayerTree(prayers, tradition).filter(({ prayer }) => !exclude.has(prayer.id)).map(({ prayer, depth }) => (
          <option key={prayer.id} value={prayer.id}>{"  ".repeat(depth)}{prayer.name}</option>
        ))}
      </select>
    </label>
  );
}

// "New prayer": its name, tradition and group, then its edit page.
export function NewPrayer({ prayers }: { prayers: Prayer[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [tradition, setTradition] = useState<Prayer["tradition"]>("jewish");
  const [parent, setParent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const { data, error } = await supabaseBrowser().from("prayers")
      .insert({ name: name.trim(), slug: "x", tradition, parent_id: parent || null }).select("slug").single();
    setBusy(false);
    if (error || !data) return setError(error?.message ?? "Couldn't add it.");
    await refreshAfterSave();
    router.push(`/song-editor/prayers/${data.slug}`);
  }

  return (
    <form onSubmit={create} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 sm:items-end">
      <label className="text-sm text-slate-600">Name<input id="new-prayer" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mi Chamocha" className="input mt-1" /></label>
      <label className="text-sm text-slate-600">Tradition
        <select id="new-prayer-tradition" value={tradition} onChange={(e) => { setTradition(e.target.value as Prayer["tradition"]); setParent(""); }} className="input mt-1">
          {Object.entries(TRADITION_LABEL).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      </label>
      <ParentSelect id="new-prayer-parent" prayers={prayers} tradition={tradition} value={parent} exclude={new Set()} onChange={setParent} />
      <div className="sm:col-span-3">
        <button type="submit" disabled={busy || !name.trim()} className="rounded-full bg-amber-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-50">
          {busy ? "Adding…" : "New prayer"}
        </button>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}

export type PrayerUse = { href: string; title: string; relation: string };

type PrayerEditorProps = { prayer: Prayer; prayers: Prayer[]; songs: PrayerUse[]; texts: PrayerUse[] };

export default function PrayerEditor(props: PrayerEditorProps) {
  return (
    <CatalogReviewProvider kind="prayer" id={props.prayer.id}>
      <PrayerEditorBody {...props} />
    </CatalogReviewProvider>
  );
}

const aliasList = (s: string) => s.split(",").map((a) => a.trim()).filter(Boolean);

function PrayerEditorBody({ prayer, prayers, songs, texts }: PrayerEditorProps) {
  const router = useRouter();
  const db = supabaseBrowser();
  const { status, run } = useCatalogSave();
  const { ctx, dirty, saveAll, Provider } = useSaveAll();
  const saved = {
    name: prayer.name, aliases: prayer.aliases.join(", "), tradition: prayer.tradition,
    parent: prayer.parent_id ?? "", sort: String(prayer.sort), notes: prayer.notes ?? "",
  };
  const [d, setD] = useState(saved);
  const changed = JSON.stringify(d) !== JSON.stringify(saved);

  async function saveDetails() {
    if (!d.name.trim()) throw new Error("A prayer needs a name.");
    const { error } = await db.from("prayers").update({
      name: d.name.trim(), tradition: d.tradition, parent_id: d.parent || null,
      aliases: aliasList(d.aliases),
      sort: Number.parseInt(d.sort, 10) || 0, notes: d.notes.trim() || null,
    }).eq("id", prayer.id);
    if (error) throw error;
  }

  function apply(accepted: CatalogSuggestion[]) {
    for (const s of accepted) {
      if (s.field === "aliases" && Array.isArray(s.value)) setD((x) => ({ ...x, aliases: [...aliasList(x.aliases), ...(s.value as string[])].join(", ") }));
      else if (s.field === "notes") setD((x) => ({ ...x, notes: String(s.value) }));
    }
  }
  const family = prayerFamily(prayers, prayer.id);
  const children = prayers.filter((p) => p.parent_id === prayer.id);
  const unused = !children.length && !songs.length && !texts.length;

  return (
    <Provider value={ctx}>
    <Unsaved name="details" save={changed ? saveDetails : null} />
    <div className="space-y-5">
      <CatalogEditorHeader
        section="Prayers"
        sectionHref="/song-editor/prayers"
        title={prayer.name}
        subtitle={<>Its page: <Link prefetch={false} href={`/prayers/${prayer.slug}`} className="text-amber-700 hover:underline">/prayers/{prayer.slug}</Link>. Renaming keeps this link.</>}
        viewHref={`/prayers/${prayer.slug}`}
        dirty={dirty}
        onSave={() => void run(saveAll)}
        status={status}
        review={{ kind: "prayer", id: prayer.id, current: { aliases: aliasList(d.aliases), notes: d.notes || null }, onApply: apply }}
      />

      <Section title="Details">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-600">Name<input id="prayer-name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className="input mt-1" /></label>
          <label className="text-sm text-slate-600">Other names (comma-separated)<input id="prayer-aliases" value={d.aliases} onChange={(e) => setD({ ...d, aliases: e.target.value })} placeholder="Mourner's Kaddish, Kaddish Yatom" className="input mt-1" /></label>
          <label className="text-sm text-slate-600">Tradition
            <select id="prayer-tradition" value={d.tradition} onChange={(e) => setD({ ...d, tradition: e.target.value as Prayer["tradition"], parent: "" })} className="input mt-1">
              {Object.entries(TRADITION_LABEL).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
          </label>
          <ParentSelect id="prayer-parent" prayers={prayers} tradition={d.tradition} value={d.parent} exclude={family} onChange={(parent) => setD({ ...d, parent })} />
          <label className="text-sm text-slate-600">Order in its group (lower comes first)<input id="prayer-sort" value={d.sort} onChange={(e) => setD({ ...d, sort: e.target.value })} inputMode="numeric" className="input mt-1" /></label>
          <label className="text-sm text-slate-600 sm:col-span-2">About it (shown on its page)<textarea id="prayer-notes" value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} rows={3} className="input mt-1" /></label>
        </div>
      </Section>

      {children.length > 0 && (
        <Section title="In this group">
          <ul className="space-y-1">
            {children.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name)).map((c) => (
              <li key={c.id} className="text-sm"><Link prefetch={false} href={`/song-editor/prayers/${c.slug}`} className="text-slate-700 hover:underline">{c.name}</Link></li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Songs and texts that use it">
        <ul className="space-y-1">
          {unused && <li className="text-sm text-slate-400">None yet. Name it as a liturgy source in the song or text editor.</li>}
          {[...texts.map((t) => ({ ...t, kind: "Text" })), ...songs.map((s) => ({ ...s, kind: "Song" }))].map((u) => (
            <li key={u.href} className="text-sm">
              <span className="text-slate-400">{u.kind}: </span>
              <Link prefetch={false} href={u.href} className="text-slate-700 hover:underline">{u.title}</Link>
              <span className="text-slate-400"> · {u.relation}</span>
            </li>
          ))}
        </ul>
      </Section>

      {unused && (
        <button
          type="button"
          onClick={() => run(async () => {
            if (!window.confirm(`Delete ${prayer.name}?`)) return;
            const { error } = await db.from("prayers").delete().eq("id", prayer.id);
            if (error) throw error;
            router.push("/song-editor/prayers");
          }, "Deleted")}
          className="rounded-full border border-red-200 px-4 py-1.5 text-sm text-red-700 hover:bg-red-50"
        >
          Delete this prayer
        </button>
      )}
    </div>
    </Provider>
  );
}
