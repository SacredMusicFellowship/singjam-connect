"use client";

import { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  usePDF,
  Document,
  Font,
  Page,
  View,
  Text,
  StyleSheet,
} from "@react-pdf/renderer";
import { SET_EXPORT_FIELDS, type SetExportField } from "@singjam/core";
import PDFPreview from "./PDFPreview";

export type PDFSong = {
  position: number;
  title: string;
  subtitle: string | null;
  key: string | null;
  tonality: string | null;
  songwriters: string;
  notes: string | null;
  leaders: string[];
};

type Field = SetExportField;
type Layout = "list" | "twoColumn";
type Paper = "LETTER" | "A4";

// Noto Sans draws the Turkish, Greek and other letters the built-in Helvetica can't.
Font.register({
  family: "Noto Sans",
  fonts: [
    { src: "/fonts/noto-sans/NotoSans-Regular.ttf" },
    { src: "/fonts/noto-sans/NotoSans-Bold.ttf", fontWeight: "bold" },
    { src: "/fonts/noto-sans/NotoSans-Italic.ttf", fontStyle: "italic" },
    { src: "/fonts/noto-sans/NotoSans-BoldItalic.ttf", fontWeight: "bold", fontStyle: "italic" },
  ],
});
// Long titles wrap at spaces, never mid-word with a hyphen.
Font.registerHyphenationCallback((word) => [word]);

function cellKey(song: PDFSong, fields: Set<Field>): string {
  const k = fields.has("key") ? song.key : null;
  const t = fields.has("tonality") ? song.tonality : null;
  if (k && t) return `${k} ${t}`;
  return k ?? t ?? "";
}

// The builder's choices, kept in this browser for the next set.
type Options = { fields: Field[]; layout: Layout; includeNumber: boolean; fontSize: number; paper: Paper };
const OPTIONS_KEY = "set-pdf-options";
const DEFAULT_OPTIONS: Options = { fields: ["subtitle", "key"], layout: "list", includeNumber: true, fontSize: 10, paper: "LETTER" };

function loadOptions(): Options {
  try {
    const saved = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return DEFAULT_OPTIONS;
    const known = new Set<string>(SET_EXPORT_FIELDS.map((f) => f.key));
    return {
      fields: Array.isArray(saved.fields) ? saved.fields.filter((f: unknown): f is Field => typeof f === "string" && known.has(f)) : DEFAULT_OPTIONS.fields,
      layout: saved.layout === "twoColumn" ? "twoColumn" : "list",
      includeNumber: typeof saved.includeNumber === "boolean" ? saved.includeNumber : DEFAULT_OPTIONS.includeNumber,
      fontSize: typeof saved.fontSize === "number" ? Math.min(14, Math.max(8, saved.fontSize)) : DEFAULT_OPTIONS.fontSize,
      paper: saved.paper === "A4" ? "A4" : "LETTER",
    };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

// ── react-pdf document (used for download and print) ──────────────────────────

const MM = 2.835;

function SetListDoc({
  setName,
  songs,
  fields,
  includeNumber,
  layout,
  fontSize,
  paper,
}: {
  setName: string;
  songs: PDFSong[];
  fields: Set<Field>;
  includeNumber: boolean;
  layout: Layout;
  fontSize: number;
  paper: Paper;
}) {
  const fs = fontSize;
  const showKey = fields.has("key") || fields.has("tonality");
  const showSubtitle = fields.has("subtitle");
  const showSW = fields.has("songwriters");
  const showLeader = fields.has("leader");
  const showNotes = fields.has("notes");
  const keyLabel = fields.has("key") && fields.has("tonality") ? "Key / Tonality"
    : fields.has("key") ? "Key" : "Tonality";

  const body = fs * 1.3;
  const sub = body * 0.82;
  const lbl = body * 0.72;
  const num = body * 0.88;
  const titleFs = body * 1.9;

  const s = StyleSheet.create({
    page: { paddingTop: 20 * MM, paddingBottom: 15 * MM, paddingHorizontal: 15 * MM, fontFamily: "Noto Sans" },
    header: { paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#e4e4e7", marginBottom: 24 },
    title: { fontSize: titleFs, fontWeight: "bold" },
    colRow: { flexDirection: "row", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: "#e4e4e7", marginBottom: 4 },
    colLabel: { fontSize: lbl, fontWeight: "bold", color: "#888888" },
    songRow: { flexDirection: "row", gap: 8, paddingTop: 6, paddingBottom: 6, borderBottomWidth: 0.5, borderBottomColor: "#f4f4f5" },
    titleCell: { flex: 1 },
    numText: { width: 16, fontSize: num, fontWeight: "bold", color: "#aaaaaa" },
    titleText: { fontSize: body, fontWeight: "bold" },
    subtitleText: { width: 110, fontSize: sub, color: "#555555" },
    keyText: { width: 72, fontSize: body, fontWeight: "bold" },
    swText: { fontSize: sub, fontStyle: "italic", color: "#999999", marginTop: 2 },
    leaderText: { fontSize: sub, fontWeight: "bold", color: "#666666", marginTop: 2 },
    notesText: { fontSize: sub, color: "#52525b", marginTop: 2 },
    cardRow: { flexDirection: "row", marginBottom: 12 },
    cardSpacer: { width: 12 },
    card: { flex: 1, borderWidth: 0.5, borderColor: "#e4e4e7", borderRadius: 4, padding: 12 },
    cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
    cardTitleRow: { flexDirection: "row", alignItems: "flex-start", gap: 4, flex: 1 },
    cardNum: { fontSize: num, fontWeight: "bold", color: "#aaaaaa" },
    cardTitle: { flex: 1, fontSize: body, fontWeight: "bold" },
    cardKey: { fontSize: body, fontWeight: "bold" },
    cardSub: { fontSize: sub, color: "#666666", marginTop: 2 },
    cardSW: { fontSize: sub, fontStyle: "italic", color: "#999999", marginTop: 2 },
    cardTonality: { fontSize: sub, color: "#aaaaaa", marginTop: 2 },
    cardLeader: { fontSize: sub, fontWeight: "bold", color: "#666666", marginTop: 2 },
    cardNotes: { fontSize: sub, color: "#52525b", marginTop: 2 },
    pageNum: { position: "absolute", bottom: 8 * MM, right: 15 * MM, fontSize: lbl, color: "#a1a1aa" },
  });

  const half = Math.ceil(songs.length / 2);
  const pairs: [PDFSong, PDFSong | null][] = Array.from({ length: half }, (_, i) => [songs[i], songs[half + i] ?? null]);

  function CardView({ song }: { song: PDFSong }) {
    return (
      <View style={s.card}>
        <View style={s.cardHead}>
          <View style={s.cardTitleRow}>
            {includeNumber && <Text style={s.cardNum}>{song.position}.</Text>}
            <Text style={s.cardTitle}>{song.title}</Text>
          </View>
          {fields.has("key") && song.key && <Text style={s.cardKey}>{song.key}</Text>}
        </View>
        {showSW && song.songwriters && <Text style={s.cardSW}>({song.songwriters})</Text>}
        {showSubtitle && song.subtitle && <Text style={s.cardSub}>{song.subtitle}</Text>}
        {fields.has("tonality") && song.tonality && <Text style={s.cardTonality}>{song.tonality}</Text>}
        {showLeader && song.leaders.length > 0 && <Text style={s.cardLeader}>Leader: {song.leaders.join(", ")}</Text>}
        {showNotes && song.notes && <Text style={s.cardNotes}>{song.notes}</Text>}
      </View>
    );
  }

  return (
    <Document>
      <Page size={paper} style={s.page}>
        <View style={s.header}>
          <Text style={s.title}>{setName}</Text>
        </View>

        {layout === "list" ? (
          <>
            <View style={s.colRow}>
              {includeNumber && <Text style={{ ...s.colLabel, width: 16 }}>#</Text>}
              <Text style={{ ...s.colLabel, flex: 1 }}>Title</Text>
              {showSubtitle && <Text style={{ ...s.colLabel, width: 110 }}>Subtitle</Text>}
              {showKey && <Text style={{ ...s.colLabel, width: 72 }}>{keyLabel}</Text>}
            </View>
            {songs.map((song) => (
              <View key={song.position} style={s.songRow} wrap={false}>
                {includeNumber && <Text style={s.numText}>{song.position}</Text>}
                <View style={s.titleCell}>
                  <Text style={s.titleText}>{song.title}</Text>
                  {showSW && song.songwriters && <Text style={s.swText}>({song.songwriters})</Text>}
                  {showLeader && song.leaders.length > 0 && <Text style={s.leaderText}>Leader: {song.leaders.join(", ")}</Text>}
                  {showNotes && song.notes && <Text style={s.notesText}>{song.notes}</Text>}
                </View>
                {showSubtitle && <Text style={s.subtitleText}>{song.subtitle ?? ""}</Text>}
                {showKey && <Text style={s.keyText}>{cellKey(song, fields)}</Text>}
              </View>
            ))}
          </>
        ) : (
          <>
            {pairs.map(([a, b], i) => (
              <View key={i} style={s.cardRow} wrap={false}>
                <CardView song={a} />
                <View style={s.cardSpacer} />
                {b ? <CardView song={b} /> : <View style={{ flex: 1 }} />}
              </View>
            ))}
          </>
        )}

        <Text
          style={s.pageNum}
          render={({ pageNumber, totalPages }) => totalPages > 1 ? `${pageNumber} / ${totalPages}` : ""}
          fixed
        />
      </Page>
    </Document>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function PDFBuilder({ setName, songs, canSeeNotes }: { setName: string; songs: PDFSong[]; canSeeNotes: boolean }) {
  const [options, setOptions] = useState<Options>(loadOptions);
  const { layout, includeNumber, fontSize, paper } = options;
  const fields = useMemo(
    () => new Set(options.fields.filter((f) => canSeeNotes || !SET_EXPORT_FIELDS.find((x) => x.key === f)?.collaboratorsOnly)),
    [options.fields, canSeeNotes],
  );

  function update(patch: Partial<Options>) {
    setOptions((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(OPTIONS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  function toggleField(f: Field) {
    update({ fields: options.fields.includes(f) ? options.fields.filter((x) => x !== f) : [...options.fields, f] });
  }

  // Regenerate the PDF once the choices settle, not on every rapid toggle.
  const [docOptions, setDocOptions] = useState({ fields, layout, includeNumber, fontSize, paper });
  useEffect(() => {
    const t = setTimeout(() => setDocOptions({ fields, layout, includeNumber, fontSize, paper }), 300);
    return () => clearTimeout(t);
  }, [fields, layout, includeNumber, fontSize, paper]);

  const doc = useMemo(
    () => <SetListDoc setName={setName} songs={songs} {...docOptions} />,
    [setName, songs, docOptions],
  );

  const [pdfInstance, updatePDF] = usePDF({ document: doc });

  useEffect(() => {
    updatePDF(doc);
  }, [doc]);

  // The preview draws each finished version; one still generating doesn't replace it.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (pdfInstance.url && !pdfInstance.loading) setPreviewUrl(pdfInstance.url);
  }, [pdfInstance.url, pdfInstance.loading]);

  // The builder fills the window below the site header, wherever that ends (the dev banner sits above it).
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const bottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      rootRef.current?.style.setProperty("--builder-top", `${Math.max(0, bottom)}px`);
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, []);

  const fieldOptions = SET_EXPORT_FIELDS.filter((f) => canSeeNotes || !f.collaboratorsOnly);

  return (
    <div ref={rootRef} className="fixed inset-x-0 top-[var(--builder-top,68px)] bottom-0 z-[5] flex bg-zinc-200">
      <main className="flex-1 min-w-0">
        <PDFPreview url={previewUrl} label={`${setName} PDF preview`} />
      </main>

      <aside className="w-64 shrink-0 bg-white border-l border-zinc-200 flex flex-col">
        <div className="p-5 border-b border-zinc-100">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">PDF Builder</p>
          <h1 className="text-sm font-semibold text-zinc-900 truncate">{setName}</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-3">Include</p>
            <div className="space-y-3">
              <label className="flex items-center justify-between text-sm text-zinc-700 cursor-pointer select-none">
                <span>Song number</span>
                <input type="checkbox" checked={includeNumber} onChange={(e) => update({ includeNumber: e.target.checked })} className="rounded accent-amber-500" />
              </label>
              {fieldOptions.map(({ key, label }) => (
                <label key={key} className="flex items-center justify-between text-sm text-zinc-700 cursor-pointer select-none">
                  <span>{label}</span>
                  <input type="checkbox" checked={fields.has(key)} onChange={() => toggleField(key)} className="rounded accent-amber-500" />
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-3">Layout</p>
            <div className="space-y-2">
              {([["list", "List"], ["twoColumn", "Two columns"]] as const).map(([value, label]) => (
                <label key={value} className="flex items-center justify-between text-sm text-zinc-700 cursor-pointer select-none">
                  <span>{label}</span>
                  <input type="radio" name="layout" value={value} checked={layout === value} onChange={() => update({ layout: value })} className="accent-amber-500" />
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-3">Paper</p>
            <div className="space-y-2">
              {([["LETTER", "US Letter"], ["A4", "A4"]] as const).map(([value, label]) => (
                <label key={value} className="flex items-center justify-between text-sm text-zinc-700 cursor-pointer select-none">
                  <span>{label}</span>
                  <input type="radio" name="paper" value={value} checked={paper === value} onChange={() => update({ paper: value })} className="accent-amber-500" />
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-3">Font size</p>
            <div className="flex items-center justify-between">
              <button
                onClick={() => update({ fontSize: Math.max(8, fontSize - 1) })}
                disabled={fontSize <= 8}
                className="px-3 py-1.5 rounded border border-zinc-300 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 transition-colors"
              >−1</button>
              <span className="text-sm font-semibold text-zinc-700 tabular-nums">{fontSize}pt</span>
              <button
                onClick={() => update({ fontSize: Math.min(14, fontSize + 1) })}
                disabled={fontSize >= 14}
                className="px-3 py-1.5 rounded border border-zinc-300 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 transition-colors"
              >+1</button>
            </div>
          </div>
        </div>

        <div className="p-5 border-t border-zinc-100 space-y-2">
          <a
            href={pdfInstance.url ?? "#"}
            download={`${setName}.pdf`}
            // While a change is still generating, a click does nothing rather than save the old version.
            onClick={(e) => { if (!pdfInstance.url || pdfInstance.loading) e.preventDefault(); }}
            className={`w-full flex items-center justify-center gap-2 rounded-full bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-400 ${pdfInstance.url ? "" : "opacity-50 pointer-events-none"}`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            {pdfInstance.url ? "Download PDF" : "Generating…"}
          </a>
          <button
            onClick={() => {
              if (!pdfInstance.url || pdfInstance.loading) return;
              const win = window.open(pdfInstance.url);
              win?.addEventListener("load", () => win.print());
            }}
            disabled={!pdfInstance.url}
            className="w-full flex items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-30 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <path d="M6 9V3h12v6" /><rect x="6" y="14" width="12" height="8" rx="1" />
            </svg>
            Print
          </button>
        </div>
      </aside>
    </div>
  );
}
