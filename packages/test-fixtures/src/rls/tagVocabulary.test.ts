import { fetchAllRows, SONG_TAG_VOCABULARY, TAG_HEADINGS, TAG_PARENTS, type VocabularyTagType } from "@singjam/core";
import { beforeAll, describe, expect, it } from "vitest";
import { anonClient } from "./localSupabase";

// The enrichment vocabulary in packages/core is a copy of the tags table. When a
// migration adds, renames or retires a tag, or moves one in the hierarchy, these
// fail until songVocabulary.ts is updated to match.

type Tag = { id: string; type: string; name: string };
type Relation = { tag_id: string; related_tag_id: string };

const TYPES = Object.keys(SONG_TAG_VOCABULARY) as VocabularyTagType[];
const sorted = (names: readonly string[]) => [...names].sort();

let tags: Tag[] = [];
let parents: Relation[] = [];

beforeAll(async () => {
  const db = anonClient();
  tags = await fetchAllRows<Tag>((from, to) => db.from("tags").select("id, type, name").in("type", TYPES).order("id").range(from, to));
  parents = await fetchAllRows<Relation>((from, to) =>
    db.from("tag_relations").select("tag_id, related_tag_id").eq("kind", "parent").order("tag_id").order("related_tag_id").range(from, to));
});

describe("the enrichment vocabulary matches the tags table", () => {
  it.each(TYPES)("%s: every tag, less the headings", (type) => {
    const names = tags.filter((t) => t.type === type).map((t) => t.name);
    expect(sorted(names.filter((n) => !TAG_HEADINGS[type].includes(n)))).toEqual(sorted(SONG_TAG_VOCABULARY[type]));
    for (const heading of TAG_HEADINGS[type]) expect(names).toContain(heading);
  });

  it.each(TYPES)("%s: every parent link", (type) => {
    const byId = new Map(tags.map((t) => [t.id, t]));
    const inDb = parents
      .map((r) => [byId.get(r.tag_id), byId.get(r.related_tag_id)] as const)
      .filter(([child, parent]) => child?.type === type && parent?.type === type)
      .map(([child, parent]) => `${child!.name} > ${parent!.name}`);
    const inCore = Object.entries(TAG_PARENTS[type]).flatMap(([child, ps]) => ps.map((p) => `${child} > ${p}`));
    expect(sorted(inDb)).toEqual(sorted(inCore));
  });
});
