import { describe, expect, it } from "vitest";
import { SONG_REPORT_AREAS, songReportAreaLabel, songReportAreas, songReportAreasLabel, songReportPrompt, songReportProblem } from "./songReports";

describe("songReportProblem", () => {
  it("accepts a report with one or more areas and a note", () => {
    expect(songReportProblem({ areas: ["title"], note: "It's “Amazing Grace”" })).toBeNull();
    expect(songReportProblem({ areas: ["songwriters", "tags"], note: "John Newton", sourceUrl: "https://hymnary.org/text/amazing_grace" })).toBeNull();
  });

  it("needs at least one area that's stored as a song report", () => {
    expect(songReportProblem({ areas: [], note: "x" })).toBe("Choose what's wrong.");
    expect(songReportProblem({ areas: null, note: "x" })).toBe("Choose what's wrong.");
    expect(songReportProblem({ areas: ["bogus"], note: "x" })).toBe("Choose what's wrong.");
    expect(songReportProblem({ areas: ["chart"], note: "x" })).toBe("Choose what's wrong.");
  });

  it("needs a note of up to 1,000 characters", () => {
    expect(songReportProblem({ areas: ["tags"], note: "   " })).toBe("Tell us what's wrong.");
    expect(songReportProblem({ areas: ["tags"], note: "a".repeat(1001) })).toBe("Reports can be up to 1,000 characters.");
  });

  it("only takes a web link as the source", () => {
    expect(songReportProblem({ areas: ["words"], note: "x", sourceUrl: "javascript:alert(1)" })).toBe("The source needs to be a web link.");
    expect(songReportProblem({ areas: ["words"], note: "x", sourceUrl: "not a link" })).toBe("The source needs to be a web link.");
    expect(songReportProblem({ areas: ["words"], note: "x", sourceUrl: `https://example.com/${"a".repeat(500)}` })).toBe("That link is too long.");
  });
});

describe("songReportAreas", () => {
  it("keeps known areas in the list's order, without the chord chart or repeats", () => {
    expect(songReportAreas(["tags", "chart", "title", "tags", "bogus"])).toEqual(["title", "tags"]);
    expect(songReportAreas(undefined)).toEqual([]);
  });
});

describe("labels and prompts", () => {
  it("puts the chord chart first, and matches the database check in migration 308", () => {
    expect(SONG_REPORT_AREAS.map((a) => a.key)).toEqual(["chart", "title", "songwriters", "recordings", "words", "musical", "tags", "links", "duplicate", "other"]);
  });

  it("labels areas", () => {
    expect(songReportAreaLabel("duplicate")).toBe("It's a duplicate");
    expect(songReportAreaLabel("nope")).toBeNull();
    expect(songReportAreasLabel(["tags", "title"])).toBe("Title · Tags");
  });

  it("asks the area's own question for one area and a general one for several", () => {
    expect(songReportPrompt(["songwriters"])).toBe("Who wrote it?");
    expect(songReportPrompt(["chart", "songwriters"])).toBe("Who wrote it?");
    expect(songReportPrompt(["songwriters", "tags"])).toBe("What's wrong, and what should it say?");
  });
});
