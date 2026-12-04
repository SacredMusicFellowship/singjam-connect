import { describe, expect, it } from "vitest";
import { verseCandidates, verseEnglishHoldsWords, versesInText } from "./verseCandidates";

const joel = { book: "Joel", chapter_start: 3, verse_start: 1, chapter_end: null, verse_end: null };

describe("versesInText", () => {
  it("finds a verse in notes, skipping its English numbering given beside it", () => {
    expect(versesInText("The title echoes Joel 3:1 (Joel 2:28 in English Bibles): your young men shall see visions.")).toEqual([[joel]]);
  });
  it("reads a verse the notes number without saying how either way, keeping what exists", () => {
    // Joel 2 has 27 verses in Hebrew, so 2:28 can only be the English numbering of 3:1.
    expect(versesInText("It quotes Joel 2:28.")).toEqual([[joel]]);
    expect(versesInText("It quotes Joel 3:1.")).toEqual([[joel, { ...joel, chapter_start: 4 }]]);
  });
  it("ignores a chapter with no verse, the New Testament, and words that aren't books", () => {
    expect(versesInText("Psalm 23 is sung here; see Acts 2:17 and Track 3:12.")).toEqual([]);
  });
});

describe("verseCandidates", () => {
  it("takes each model's sure answer and every verse in the notes, saying where each came from", () => {
    expect(verseCandidates({ claudeScripture: "Joel 3:1", savedNotes: "From Joel 2:28.", wikipediaNotes: "No verse here." })).toEqual([
      { from: "claude", readings: [joel] },
      { from: "saved notes", readings: [joel] },
    ]);
  });
});

describe("verseEnglishHoldsWords", () => {
  const koren = "And it shall come to pass afterwards, that I will pour out my spirit upon all flesh; and your sons and your daughters shall prophesy, your old men shall dream dreams, your young men shall see visions";
  it("finds a song's English line in a translation of the verse", () => {
    expect(verseEnglishHoldsWords([koren], ["And the Youth Shall See Visions"])).toBe(true);
    expect(verseEnglishHoldsWords(["<span>Your old men shall dream dreams</span>"], ["Old men dream"])).toBe(true);
  });
  it("needs two meaningful words and most of the line", () => {
    expect(verseEnglishHoldsWords(["Sing unto the LORD a new song"], ["Praise the Lord"])).toBe(false);
    expect(verseEnglishHoldsWords([koren], ["The harbour lights shall see us home tonight"])).toBe(false);
  });
});
