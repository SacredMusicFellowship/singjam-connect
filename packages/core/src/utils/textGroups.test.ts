import { describe, expect, it } from "vitest";
import { groupWordsOnlyTexts, settingMelody } from "./textGroups";

const row = (id: string, text: string | null, tune: string | null = null) => ({
  song_id: id, slug: id, title: "Harbour Hymn", display_artist: null,
  card_identity: { text_slug: text, tune, music: [] as string[] }, recording_artists: null,
});

describe("groupWordsOnlyTexts", () => {
  it("shows a text the writer wrote only the words of once, where its first setting was", () => {
    const list = [row("a", "harbour-hymn", "Saltmarsh"), row("b", null), row("c", "harbour-hymn", "Kestrel")];
    const items = groupWordsOnlyTexts(list, () => "Words");
    expect(items.map((i) => ("text" in i ? `text:${i.text.slug}:${i.text.rows.length}` : `song:${i.song.song_id}`))).toEqual(["text:harbour-hymn:2", "song:b"]);
  });
  it("keeps each song apart when the writer also wrote music, or the text has one setting", () => {
    const list = [row("a", "harbour-hymn"), row("c", "harbour-hymn"), row("d", "lone-psalm")];
    const roles: Record<string, string> = { a: "Music & words", c: "Words", d: "Words" };
    expect(groupWordsOnlyTexts(list, (r) => roles[r.song_id]).every((i) => "song" in i)).toBe(true);
  });
});

describe("settingMelody", () => {
  it("names a setting by its tune, then its music's writers, then its recording", () => {
    expect(settingMelody(row("a", "t", "Kingsfold"))).toBe("Kingsfold");
    expect(settingMelody({ ...row("a", "t"), card_identity: { music: ["Traditional", "Yoel Sykes"] } })).toBe("Yoel Sykes");
    expect(settingMelody({ ...row("a", "t"), recording_artists: [{ name: "Nava Tehila", year: 2013 }] })).toBe("Nava Tehila");
  });
});
