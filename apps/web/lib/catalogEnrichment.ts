import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CATALOG_FIELD_RULES, CATALOG_FIELDS, hymnaryTunePublication, reviewCatalog,
  type CatalogAnswer, type CatalogKind, type CatalogSources,
} from "@singjam/core";
import { askClaudeJson, askClaudeText, askGptJson, type ModelUsage } from "@/lib/enrichmentModels";
import { USER_AGENT, lookUpHymnary, lookUpHymnaryTune, lookUpSefaria, norm } from "@/lib/enrichmentSources";
import { recordEnrichmentUsage } from "@/lib/enrichmentDb";
import { timed, type SourceCheck } from "@/lib/songEnrichment";

// "Suggest improvements" for a text, tune or prayer: the same sources songs
// use where they apply (Hymnary, Sefaria, Wikipedia) and the same two models,
// decided by core's reviewCatalog and kept for the editor to review.

// `named`: false for a tune known only by its composers or mode, which no
// hymnal or article lists under that label.
type Subject = { kind: CatalogKind; name: string; named: boolean; otherNames: string[]; context: string[]; jewish: boolean };

async function loadSubject(admin: SupabaseClient, kind: CatalogKind, id: string): Promise<Subject> {
  if (kind === "text") {
    const { data, error } = await admin.from("texts")
      .select("title, first_line, text_titles(title), text_credits(role, people(name)), text_tags(tags(type, name)), songs(title)")
      .eq("id", id).single();
    if (error || !data) throw error ?? new Error(`text ${id} not found`);
    const t = data as any;
    const tags = (t.text_tags ?? []).map((x: any) => x.tags).filter(Boolean);
    const jewish = tags.some((g: any) => /jewish|hebrew/i.test(g.name));
    return {
      kind, name: t.title, named: true, otherNames: (t.text_titles ?? []).map((x: any) => x.title), jewish,
      context: [
        t.first_line ? `First line: "${t.first_line}"` : null,
        (t.text_credits ?? []).length ? `Credited to: ${(t.text_credits ?? []).map((c: any) => `${c.people?.name} (${c.role})`).join(", ")}` : null,
        tags.length ? `Tags: ${tags.map((g: any) => g.name).join(", ")}` : null,
        (t.songs ?? []).length ? `Songs that set it: ${(t.songs ?? []).map((s: any) => s.title).slice(0, 5).join(", ")}` : null,
      ].filter((x): x is string => !!x),
    };
  }
  if (kind === "tune") {
    const { data, error } = await admin.from("tunes")
      .select("name, tune_label, meter, tune_credits(role, people(name)), songs(title, texts(title))")
      .eq("id", id).single();
    if (error || !data) throw error ?? new Error(`tune ${id} not found`);
    const t = data as any;
    return {
      kind, name: t.name ?? t.tune_label, named: !!t.name, otherNames: [], jewish: false,
      context: [
        t.meter ? `Meter: ${t.meter}` : null,
        (t.tune_credits ?? []).length ? `Credited to: ${(t.tune_credits ?? []).map((c: any) => `${c.people?.name} (${c.role})`).join(", ")}` : null,
        (t.songs ?? []).length ? `Sung to it: ${(t.songs ?? []).map((s: any) => s.texts?.title ?? s.title).slice(0, 5).join(", ")}` : null,
      ].filter((x): x is string => !!x),
    };
  }
  const { data, error } = await admin.from("prayers").select("name, aliases, tradition, parent:prayers!parent_id(name)").eq("id", id).single();
  if (error || !data) throw error ?? new Error(`prayer ${id} not found`);
  const p = data as any;
  return {
    kind, name: p.name, named: true, otherNames: p.aliases ?? [], jewish: p.tradition === "jewish",
    context: [`Tradition: ${p.tradition === "jewish" ? "Jewish" : "Christian"}`, p.parent?.name ? `Part of: ${p.parent.name}` : null].filter((x): x is string => !!x),
  };
}

const NOUN: Record<CatalogKind, string> = { text: "song text (the words a song sets)", tune: "hymn or song tune", prayer: "prayer or part of a religious service" };

function prompt(s: Subject) {
  const fields = CATALOG_FIELDS[s.kind];
  return {
    system: `You are a careful researcher of sacred and traditional music filling gaps in a catalogue. Accuracy matters more than coverage: a wrong value is far worse than a missing one. Never guess facts you are unsure of.
Answer in JSON only: {"fields": {"<field>": {"v": <value>, "c": "high" | "medium" | "low"}}}. Leave out a field you know nothing about.

Fields:
${fields.map((f) => `- ${CATALOG_FIELD_RULES[f]}`).join("\n")}`,
    user: `A ${NOUN[s.kind]}: "${s.name}"${s.otherNames.length ? ` (also: ${s.otherNames.join(", ")})` : ""}
${s.context.join("\n")}
Answer about this ${s.kind}, not another with the same name. Fill these fields: ${fields.join(", ")}.`,
  };
}

// The article about it, when its title is one of the names it goes by.
async function wikipediaArticle(s: Subject, usage: ModelUsage[]) {
  const wiki = "https://en.wikipedia.org";
  const hint = s.kind === "tune" ? "hymn tune" : s.kind === "prayer" ? "prayer" : "";
  const search = await fetch(`${wiki}/w/api.php?action=query&list=search&srlimit=5&format=json&srsearch=${encodeURIComponent(`${s.name} ${hint}`.trim())}`, {
    headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15_000),
  });
  if (!search.ok) return null;
  const names = [s.name, ...s.otherNames].map(norm).filter(Boolean);
  const bare = (t: string) => norm(t.replace(/\([^)]*\)/g, ""));
  const hit = ((await search.json()).query?.search ?? []).find((h: { title: string }) => names.includes(bare(h.title)));
  if (!hit) return null;
  const res = await fetch(`${wiki}/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) return null;
  const page = await res.json();
  if (page.type === "disambiguation" || !page.extract) return null;
  const facts = await askClaudeJson<{ notes: string | null; alternate_titles: string[] }>({
    system: "You extract facts from a Wikipedia excerpt. Use only what the excerpt states; never add facts from memory.",
    user: `${s.kind[0].toUpperCase()}${s.kind.slice(1)}: "${s.name}"\n\nWikipedia excerpt:\n${page.extract}\n\nReturn JSON with:
- notes: two or three sentences, in your own words (do not copy phrasing), on what it is, where it comes from and how it is used. Null if the excerpt has nothing useful.
- alternate_titles: other names the excerpt says it is known by, excluding "${s.name}". Empty if none.`,
  }, {
    type: "object", additionalProperties: false, required: ["notes", "alternate_titles"],
    properties: { notes: { type: ["string", "null"] }, alternate_titles: { type: "array", items: { type: "string" } } },
  }, null, 2000, "catalog wikipedia", usage);
  return facts ? { ...facts, title: page.title, url: page.content_urls?.desktop?.page ?? `${wiki}/wiki/${encodeURIComponent(hit.title)}` } : null;
}

export async function proposeCatalogReview(admin: SupabaseClient, kind: CatalogKind, id: string) {
  const s = await loadSubject(admin, kind, id);
  const usage: ModelUsage[] = [];
  const checks: SourceCheck[] = [];
  const p = prompt(s);
  const [gpt, claude, hymnary, hymnaryTune, sefaria, wikipedia] = await Promise.all([
    timed("GPT", 150_000, checks, () => askGptJson<CatalogAnswer>(p, "fields", `${kind} review`, usage)),
    timed("Claude", 150_000, checks, async () => (await askClaudeText(p, "fields", 4000, `${kind} review`, usage)) as CatalogAnswer | null),
    kind === "text" && !s.jewish ? timed("Hymnary", 60_000, checks, () => lookUpHymnary(s.name)) : null,
    kind === "tune" && s.named ? timed("Hymnary", 60_000, checks, () => lookUpHymnaryTune(s.name)) : null,
    s.jewish ? timed("Sefaria", 45_000, checks, () => lookUpSefaria([s.name, ...s.otherNames])) : null,
    s.named ? timed("Wikipedia", 90_000, checks, () => wikipediaArticle(s, usage)) : null,
  ]);
  const text = hymnary?.[0];
  const sources: CatalogSources = {
    gpt, claude,
    hymnaryText: text ? { firstLine: text.firstLine, authors: text.authors, url: text.url } : null,
    hymnaryTune: hymnaryTune ? { composers: hymnaryTune.composers, meter: hymnaryTune.meter, url: hymnaryTune.url, ...hymnaryTunePublication(hymnaryTune.sources) } : null,
    sefaria: sefaria ? { hebrewTitle: sefaria.hebrewTitle, url: sefaria.url } : null,
    wikipedia,
  };
  const order = ["GPT", "Claude", "Hymnary", "Sefaria", "Wikipedia"];
  checks.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return { suggestions: reviewCatalog(kind, sources), checks, wikipedia: wikipedia ? { title: wikipedia.title, url: wikipedia.url } : null, usage };
}

// Runs a review and keeps it for the editor. The requested-at stamp lets the
// editor ignore an older run that finishes late.
export async function runCatalogReview(admin: SupabaseClient, kind: CatalogKind, id: string, requestedAt: string) {
  let proposal: Record<string, unknown>;
  try {
    const { usage, ...review } = await proposeCatalogReview(admin, kind, id);
    console.log(`[catalog-review] ${kind} ${id}: usage ${JSON.stringify(usage)}`);
    await recordEnrichmentUsage(admin, null, "review", usage, review.checks, { kind, id });
    proposal = { requested_at: requestedAt, finished_at: new Date().toISOString(), ...review };
  } catch (e) {
    console.error(`[catalog-review] ${kind} ${id} failed: ${e instanceof Error ? e.message : String(e)}`);
    proposal = { requested_at: requestedAt, finished_at: new Date().toISOString(), error: true };
  }
  await admin.from("catalog_enrichment_proposals")
    .update({ proposal, updated_at: new Date().toISOString() })
    .eq("kind", kind).eq("entity_id", id).eq("proposal->>requested_at", requestedAt);
}
