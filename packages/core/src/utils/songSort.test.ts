import { describe, expect, it } from "vitest";
import { SONG_SORT_LABEL, keepSettingsTogether, songSortOptions } from "./songSort";

describe("songSortOptions", () => {
  it("labels each sort the same way, in the order asked for", () => {
    expect(songSortOptions(["title_asc", "title_desc", "popularity"])).toEqual([
      { value: "title_asc", label: "A–Z" },
      { value: "title_desc", label: "Z–A" },
      { value: "popularity", label: "Most known" },
    ]);
    expect(SONG_SORT_LABEL.popularity).toBe("Most known");
  });
  it("labels a songbook's own order", () => {
    expect(songSortOptions(["book_order"])).toEqual([{ value: "book_order", label: "Book order" }]);
  });
});

describe("keepSettingsTogether", () => {
  const song = (title: string, text: string | null) => ({ title, text });
  it("pulls later settings of a text up beside the first, keeping everything else in order", () => {
    const list = [song("Love Divine (Hyfrydol)", "love"), song("Jolene", null), song("Amazing Grace", "grace"), song("Love Divine (Blaenwern)", "love"), song("Shenandoah", null)];
    expect(keepSettingsTogether(list, (s) => s.text).map((s) => s.title)).toEqual([
      "Love Divine (Hyfrydol)", "Love Divine (Blaenwern)", "Jolene", "Amazing Grace", "Shenandoah",
    ]);
  });
  it("leaves a list with no shared texts unchanged", () => {
    const list = [song("A", "a"), song("B", null), song("C", "c")];
    expect(keepSettingsTogether(list, (s) => s.text)).toEqual(list);
  });
});
