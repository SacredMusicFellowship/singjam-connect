import { describe, expect, it } from "vitest";
import { SONG_REPORT_AREAS, songReportAreaLabel, songReportProblem } from "./songReports";

describe("songReportProblem", () => {
  it("accepts a report with an area and a note", () => {
    expect(songReportProblem({ area: "title", note: "It's “Amazing Grace”" })).toBeNull();
    expect(songReportProblem({ area: "songwriters", note: "John Newton", sourceUrl: "https://hymnary.org/text/amazing_grace" })).toBeNull();
  });

  it("needs an area that's stored as a song report", () => {
    expect(songReportProblem({ area: null, note: "x" })).toBe("Choose what's wrong.");
    expect(songReportProblem({ area: "bogus", note: "x" })).toBe("Choose what's wrong.");
    expect(songReportProblem({ area: "chart", note: "x" })).toBe("Choose what's wrong.");
  });

  it("needs a note of up to 1,000 characters", () => {
    expect(songReportProblem({ area: "tags", note: "   " })).toBe("Tell us what's wrong.");
    expect(songReportProblem({ area: "tags", note: "a".repeat(1001) })).toBe("Reports can be up to 1,000 characters.");
  });

  it("only takes a web link as the source", () => {
    expect(songReportProblem({ area: "words", note: "x", sourceUrl: "javascript:alert(1)" })).toBe("The source needs to be a web link.");
    expect(songReportProblem({ area: "words", note: "x", sourceUrl: "not a link" })).toBe("The source needs to be a web link.");
    expect(songReportProblem({ area: "words", note: "x", sourceUrl: `https://example.com/${"a".repeat(500)}` })).toBe("That link is too long.");
  });
});

describe("SONG_REPORT_AREAS", () => {
  it("matches the database check in migration 305, plus the chord chart", () => {
    expect(SONG_REPORT_AREAS.map((a) => a.key)).toEqual(["title", "songwriters", "recordings", "words", "musical", "tags", "links", "duplicate", "chart", "other"]);
  });

  it("labels each area", () => {
    expect(songReportAreaLabel("duplicate")).toBe("It's a duplicate");
    expect(songReportAreaLabel("nope")).toBeNull();
  });
});
