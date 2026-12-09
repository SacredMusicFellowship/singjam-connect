import { describe, expect, it } from "vitest";
import { earliestSongDate, formatYear, yearSpanStart } from "./yearDisplay";

describe("formatYear", () => {
  it("shows a date at its precision", () => {
    expect(formatYear(1719, "exact")).toBe("1719");
    expect(formatYear(1600, "circa")).toBe("c. 1600");
    expect(formatYear(1846, "decade")).toBe("1840s");
    expect(formatYear(1550, "century")).toBe("16th c.");
    expect(formatYear(750, "century")).toBe("8th c.");
    expect(formatYear(1250, "century")).toBe("13th c.");
    expect(formatYear(1050, "century")).toBe("11th c.");
    expect(formatYear(2001, "century")).toBe("21st c.");
    expect(formatYear(null, "exact")).toBeNull();
  });
});

describe("yearSpanStart", () => {
  it("starts a span at its first year", () => {
    expect(yearSpanStart(1850, "century")).toBe(1801);
    expect(yearSpanStart(1900, "century")).toBe(1801);
    expect(yearSpanStart(1847, "decade")).toBe(1840);
    expect(yearSpanStart(1847, "circa")).toBe(1847);
  });
});

describe("earliestSongDate", () => {
  it("shows the written date at its precision when it comes first", () => {
    expect(earliestSongDate(1850, "century", [2021, 1993])).toBe("19th c.");
    expect(earliestSongDate(1961, "exact", [1962])).toBe("1961");
  });

  it("falls back to the earliest recording year", () => {
    expect(earliestSongDate(null, "exact", [1975, null, 1968])).toBe("1968");
    expect(earliestSongDate(1990, "decade", [1985])).toBe("1985");
    expect(earliestSongDate(null, null, [])).toBeNull();
  });
});
