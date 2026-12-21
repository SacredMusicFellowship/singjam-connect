import { describe, expect, it } from "vitest";
import {
  auditFingerprint,
  classifyChartUrl,
  looksLikeCompilation,
  normalizedLine,
  recordingYearProblem,
} from "./songAudit";

describe("auditFingerprint", () => {
  it("is stable for the same values", () => {
    expect(auditFingerprint("tags", "Jewish", "Reform")).toBe(auditFingerprint("tags", "Jewish", "Reform"));
  });

  it("changes when any value changes", () => {
    expect(auditFingerprint("tags", "Jewish", "Reform")).not.toBe(auditFingerprint("tags", "Jewish", "Orthodox"));
  });

  it("does not confuse boundaries between values", () => {
    expect(auditFingerprint("ab", "c")).not.toBe(auditFingerprint("a", "bc"));
  });

  it("treats null and undefined as empty", () => {
    expect(auditFingerprint("x", null, "y")).toBe(auditFingerprint("x", undefined, "y"));
  });

  it("is eight hex characters", () => {
    expect(auditFingerprint("anything")).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe("normalizedLine", () => {
  it("folds case, accents and punctuation", () => {
    expect(normalizedLine("  Mí Chamócha, Adonai!  ")).toBe("mi chamocha adonai");
  });

  it("drops apostrophes inside words instead of splitting them", () => {
    expect(normalizedLine("You're worthy")).toBe("youre worthy");
    expect(normalizedLine("You’re worthy")).toBe("youre worthy");
  });

  it("keeps non-Latin letters", () => {
    expect(normalizedLine("בָּרְכוּ אֶת")).toBe(normalizedLine("ברכו את"));
  });
});

describe("classifyChartUrl", () => {
  it("accepts the canonical chords form", () => {
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/tab/hillsong-worship/stronger-chords-1041085")).toBe(
      "canonical"
    );
  });

  it("accepts a personal chart", () => {
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/user/tab/view?h=abc123&tab_id=456")).toBe("personal");
  });

  it("flags Official charts", () => {
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/tab/artist/this-christmas-official-5573727")).toBe(
      "official"
    );
  });

  it("flags non-chords tab types", () => {
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/tab/artist/song-tabs-12345")).toBe("wrong_type");
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/tab/artist/song-ukulele-12345")).toBe("wrong_type");
  });

  it("flags a bare tab id", () => {
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/tab/1041085")).toBe("bare_id");
  });

  it("marks older URL shapes legacy", () => {
    expect(classifyChartUrl("https://www.ultimate-guitar.com/tab/artist/song-chords-123")).toBe("legacy");
    expect(classifyChartUrl("https://tabs.ultimate-guitar.com/a/artist/song_crd.htm")).toBe("legacy");
  });

  it("rejects other sites", () => {
    expect(classifyChartUrl("https://www.azchords.com/song")).toBe("not_ultimate_guitar");
    expect(classifyChartUrl("not a url")).toBe("not_ultimate_guitar");
  });
});

describe("looksLikeCompilation", () => {
  it("flags compilation and reissue album names", () => {
    expect(looksLikeCompilation("The Best of Bill & Gloria Gaither")).toBe(true);
    expect(looksLikeCompilation("Greatest Hits, Vol. 2")).toBe(true);
    expect(looksLikeCompilation("20th Anniversary Edition")).toBe(true);
    expect(looksLikeCompilation("Snapshots: The Best of Kol B'Seder")).toBe(true);
  });

  it("leaves ordinary album names alone", () => {
    expect(looksLikeCompilation("Mighty to Save")).toBe(false);
    expect(looksLikeCompilation("The Collection Plate Sessions")).toBe(true); // "the collection" matches by design
    expect(looksLikeCompilation("Water in the Desert")).toBe(false);
  });
});

describe("recordingYearProblem", () => {
  const now = new Date("2026-12-21T00:00:00Z");

  it("accepts a plausible year", () => {
    expect(recordingYearProblem(1996, now)).toBeNull();
    expect(recordingYearProblem(2027, now)).toBeNull();
  });

  it("flags years before commercial recording and in the future", () => {
    expect(recordingYearProblem(1875, now)).toMatch(/before/);
    expect(recordingYearProblem(2030, now)).toMatch(/future/);
  });
});
