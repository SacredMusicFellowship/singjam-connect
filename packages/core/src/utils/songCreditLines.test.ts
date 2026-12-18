import { describe, expect, it } from "vitest";
import type { SourceRef } from "./scripture";
import { songCreditLines, songPartOrigin } from "./songCreditLines";

const p = (name: string, slug?: string) => ({ name, slug });

describe("songCreditLines", () => {
  it("gives one Words & music line when the same people wrote both", () => {
    expect(songCreditLines({ composers: [p("Chris Tomlin", "chris-tomlin")], lyricists: [p("Chris Tomlin", "chris-tomlin")], musicCultures: [], lyricsCultures: [] }))
      .toEqual([{ label: "Words & music", groups: [[{ text: "Chris Tomlin", link: { kind: "person", key: "chris-tomlin" } }]] }]);
  });
  it("splits words and music, leading the music with a named tune", () => {
    const lines = songCreditLines({
      composers: [p("Traditional")], lyricists: [p("Robert Robinson", "robert-robinson")],
      musicCultures: ["American"], lyricsCultures: [],
      text: { slug: "come-thou-fount", songs: [{ count: 3 }], text_sources: [{ book: "1 Samuel", chapter_start: 7, verse_start: 12, relation: "inspired" }] },
      tune: { name: "Nettleton", slug: "nettleton" },
    });
    expect(lines).toEqual([
      { label: "Words", groups: [
        [{ text: "Robert Robinson", link: { kind: "person", key: "robert-robinson" } }],
        [{ text: "also sung to 2 other tunes", link: { kind: "text", key: "come-thou-fount" } }],
      ] },
      { label: "Music", groups: [
        [{ text: "Nettleton", link: { kind: "tune", key: "nettleton" } }],
        [{ text: "Traditional American", link: { kind: "culture", key: "American", traditional: true } }],
      ] },
    ]);
  });
  it("shows the scripture the words set and leaves out a text sung by no other song", () => {
    const lines = songCreditLines({
      composers: [p("Traditional")], lyricists: [p("Traditional")], musicCultures: [], lyricsCultures: [],
      text: { slug: "hinei-ma-tov", songs: [{ count: 1 }], text_sources: [{ book: "Psalms", chapter_start: 133, verse_start: 1 }] },
    });
    expect(lines[0]).toEqual({ label: "Words", groups: [
      [{ text: "Traditional", link: { kind: "person", key: "Traditional" } }],
      [{ text: "Psalm 133:1", link: { kind: "scripture", key: "psalms/133" } }],
    ] });
  });
  it("says a paraphrase is after its psalm and links a non-scripture source to the text", () => {
    const watts = songCreditLines({
      composers: [p("William Croft")], lyricists: [p("Isaac Watts")], musicCultures: [], lyricsCultures: [],
      text: { slug: "o-god", songs: [{ count: 2 }], text_sources: [{ book: "Psalms", chapter_start: 90, verse_start: null, relation: "metrical" }] },
    });
    expect(watts[0].groups.slice(1)).toEqual([
      [{ text: "after Psalm 90", link: { kind: "scripture", key: "psalms/90" } }],
      [{ text: "also sung to 1 other tune", link: { kind: "text", key: "o-god" } }],
    ]);
    const yedid = songCreditLines({
      composers: [p("Sara Zweig")], lyricists: [p("Elazar Azikri")], musicCultures: [], lyricsCultures: [],
      text: { slug: "yedid-nefesh", songs: [{ count: 1 }], text_sources: [{ book: null, chapter_start: null, verse_start: null, citation: "Sefer Charedim (Venice, 1601)", relation: "quoted" }] },
    });
    expect(yedid[0].groups[1]).toEqual([{ text: "Sefer Charedim (Venice, 1601)", link: { kind: "text", key: "yedid-nefesh" } }]);
  });
  it("shows a song's own scripture, with no text, and prefers it to its text's on a tie", () => {
    const own = songCreditLines({
      composers: [p("Ana Reyes")], lyricists: [p("Ana Reyes")], musicCultures: [], lyricsCultures: [],
      sources: [{ book: "Psalms", chapter_start: 121, verse_start: 1, verse_end: 2, relation: "quoted" }],
    });
    expect(own[0]).toEqual({ label: "Words", groups: [
      [{ text: "Ana Reyes", link: { kind: "person", key: "Ana Reyes" } }],
      [{ text: "Psalm 121:1–2", link: { kind: "scripture", key: "psalms/121" } }],
    ] });
    const both = songCreditLines({
      composers: [p("Ana Reyes")], lyricists: [p("Isaac Watts")], musicCultures: [], lyricsCultures: [],
      text: { slug: "o-god", songs: [{ count: 1 }], text_sources: [{ book: "Psalms", chapter_start: 90, verse_start: null, relation: "metrical" }] },
      sources: [{ book: "Isaiah", chapter_start: 40, verse_start: 31, relation: "metrical" }],
    });
    expect(both[0].groups[1]).toEqual([{ text: "after Isaiah 40:31", link: { kind: "scripture", key: "isaiah/40" } }]);
    const ownCitation = songCreditLines({
      composers: [p("Ana Reyes")], lyricists: [p("Ana Reyes")], musicCultures: [], lyricsCultures: [],
      sources: [{ book: null, chapter_start: null, verse_start: null, citation: "Kabbalat Shabbat", relation: "quoted" }],
    });
    expect(ownCitation[0].groups[1]).toEqual([{ text: "Kabbalat Shabbat", link: null }]);
  });
  it("shows both the verse and the place in the service, verse first, wherever each is saved", () => {
    const job = { book: "Job", chapter_start: 25, verse_start: 2, corpus: "tanakh", relation: "quoted" };
    const service = { book: null, chapter_start: null, verse_start: null, citation: "Amidah and Kaddish", corpus: "liturgy", relation: "quoted" };
    const both = [
      [{ text: "Job 25:2", link: { kind: "scripture", key: "job/25" } }],
      [{ text: "Amidah and Kaddish", link: null }],
    ];
    const words = (own: SourceRef[], fromText: SourceRef[]) => songCreditLines({
      composers: [], lyricists: [], musicCultures: [], lyricsCultures: [],
      text: { slug: "oseh-shalom", songs: [{ count: 1 }], text_sources: fromText }, sources: own,
    });
    expect(words([], [service, job])).toEqual([{ label: "Words", groups: both }]);
    expect(words([job], [service])).toEqual([{ label: "Words", groups: both }]);
    expect(words([service], [job])).toEqual([{ label: "Words", groups: both }]);
    expect(words([], [service, { ...job, relation: "inspired" }])).toEqual([{ label: "Words", groups: [both[1]] }]);
    expect(words([{ ...service, citation: "Shabbat, Maariv" }], [service])[0]!.groups)
      .toEqual([[{ text: "Shabbat, Maariv", link: null }, { text: "Amidah and Kaddish", link: null, sep: " and " }]]);
  });

  it("names each prayer the words come from, opening its page, then who added words", () => {
    const prayer = (name: string, slug: string) => ({ book: null, chapter_start: null, verse_start: null, corpus: "liturgy", relation: "quoted", prayers: { name, slug } });
    const lines = songCreditLines({
      composers: [{ name: "Elana Jagoda", slug: "elana-jagoda" }], lyricists: [], addedLyricists: [{ name: "Elana Jagoda", slug: "elana-jagoda" }],
      musicCultures: [], lyricsCultures: [],
      text: { slug: "oseh-shalom", songs: [{ count: 1 }], text_sources: [prayer("Amidah", "amidah"), prayer("Kaddish", "kaddish")] },
      sources: [prayer("Kaddish", "kaddish")],
    });
    expect(lines[0]).toEqual({ label: "Words", groups: [
      [{ text: "Kaddish", link: { kind: "prayer", key: "kaddish" } }, { text: "Amidah", link: { kind: "prayer", key: "amidah" }, sep: " and " }],
      [{ lead: "added words by ", text: "Elana Jagoda", link: { kind: "person", key: "elana-jagoda" } }],
    ] });
  });

  it("dates the words and the music at their precision", () => {
    const lines = songCreditLines({
      composers: [p("Rowland H. Prichard")], lyricists: [p("Charles Wesley")], musicCultures: [], lyricsCultures: [],
      text: { slug: "love-divine", year: 1747, year_precision: "exact", songs: [{ count: 1 }] },
      tune: { name: "Hyfrydol", slug: "hyfrydol", year: 1844, year_precision: "exact" },
    });
    expect(lines.map((l) => l.groups.map((g) => g.map((c) => c.text).join(", ")).join(" · "))).toEqual(["Charles Wesley · 1747", "Hyfrydol · Rowland H. Prichard · 1844"]);
    const old = songCreditLines({ composers: [p("Traditional")], lyricists: [p("Traditional")], musicCultures: [], lyricsCultures: [], text: { slug: "maoz", year: 1250, year_precision: "century", songs: [{ count: 1 }] } });
    expect(old[0].groups[1]).toEqual([{ text: "13th c.", link: null }]);
  });
  it("ignores an unnamed tune and leaves out empty lines", () => {
    expect(songCreditLines({ composers: [p("Shlomo Carlebach")], lyricists: [], musicCultures: [], lyricsCultures: [], tune: { name: null, slug: "tune-1" } }))
      .toEqual([{ label: "Music", groups: [[{ text: "Shlomo Carlebach", link: { kind: "person", key: "Shlomo Carlebach" } }]] }]);
  });

  it("names a community origin on both words and music, and a culture per part otherwise", () => {
    const sephardi = { text: "Jewish (Sephardi)", kind: "community" as const, key: "Sephardi" };
    const lines = songCreditLines({ composers: [p("Traditional")], lyricists: [p("Traditional")], musicCultures: ["Israeli"], lyricsCultures: ["Israeli"], origin: sephardi });
    expect(lines).toEqual([{ label: "Words & music", groups: [[{ text: "Traditional Jewish (Sephardi)", link: { kind: "community", key: "Sephardi", traditional: true } }]] }]);
    const irish = songCreditLines({ composers: [p("Traditional")], lyricists: [p("Traditional")], musicCultures: ["Irish"], lyricsCultures: ["Irish"], origin: { text: "Irish", kind: "culture", key: "Irish" } });
    expect(irish[0].groups[0][0].link).toEqual({ kind: "culture", key: "Irish", traditional: true });
  });

  it("names a part's own tag over the song's community origin, keeping the song's form when it's the same tag", () => {
    const sephardi = { text: "Jewish (Sephardi)", kind: "community" as const, key: "Sephardi" };
    const lines = songCreditLines({
      composers: [p("Traditional")], lyricists: [p("Traditional")], musicCultures: ["Sephardi"], lyricsCultures: ["Jewish"], origin: sephardi,
      musicOrigin: { text: "Sephardi", kind: "community", key: "Sephardi" }, lyricsOrigin: { text: "Jewish", kind: "community", key: "Jewish" },
    });
    expect(lines).toEqual([
      { label: "Words", groups: [[{ text: "Traditional Jewish", link: { kind: "community", key: "Jewish", traditional: true } }]] },
      { label: "Music", groups: [[{ text: "Traditional Jewish (Sephardi)", link: { kind: "community", key: "Sephardi", traditional: true } }]] },
    ]);
  });

  it("reads a part's own origin from its tags", () => {
    const rows = [
      { context: "general", tags: { name: "Jewish", type: "community" } },
      { context: "music", tags: { name: "Sephardi", type: "community" } },
    ];
    expect(songPartOrigin(rows, "music")).toEqual({ text: "Sephardi", kind: "community", key: "Sephardi" });
    expect(songPartOrigin(rows, "lyrics")).toBeNull();
  });
});

describe("songCreditLines with a tune's own credits", () => {
  const base = { composers: [{ name: "Traditional" }, { name: "Ralph Vaughan Williams" }], lyricists: [{ name: "Phillips Brooks" }], musicCultures: ["American"], lyricsCultures: ["American"] };
  const text = (line: { groups: { lead?: string; text: string }[][] }) => line.groups.map((g) => g.map((c) => `${c.lead ?? ""}${c.text}`).join(", ")).join(" · ");
  it("credits the tune's composer and arranger with the tune's origin", () => {
    const lines = songCreditLines({ ...base, tune: {
      name: "Kingsfold", slug: "kingsfold", year: 1906,
      tune_credits: [{ role: "arranger", people: { name: "Ralph Vaughan Williams", slug: "rvw" } }, { role: "composer", people: { name: "Traditional", slug: "traditional" } }],
      tune_tags: [{ tags: { name: "English", type: "culture" } }, { tags: { name: "Christian", type: "community" } }],
    } });
    expect(text(lines.find((l) => l.label === "Music")!)).toBe("Kingsfold · Traditional English, arr. Ralph Vaughan Williams · 1906");
  });
  it("falls back to the song's composers when the tune credits none", () => {
    const lines = songCreditLines({ ...base, composers: [{ name: "Lewis H. Redner" }], tune: { name: "St. Louis", slug: "st-louis", tune_credits: [], tune_tags: [] } });
    expect(text(lines.find((l) => l.label === "Music")!)).toBe("St. Louis · Lewis H. Redner");
  });
});
