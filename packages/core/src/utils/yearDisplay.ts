// Dates on texts and tunes are a year plus a precision (migration 225): exact,
// circa, decade or century ("16th c." is stored as a year in that century).
// The SQL year_span() turns the same pair into the years a filter matches.
export type YearPrecision = "exact" | "circa" | "decade" | "century";

const ordinal = (n: number) => {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${tail}`;
};

// "1719", "c. 1600", "1840s", "16th c."
export function formatYear(year: number | null | undefined, precision?: string | null): string | null {
  if (year == null) return null;
  if (precision === "circa") return `c. ${year}`;
  if (precision === "decade") return `${year - (year % 10)}s`;
  if (precision === "century") return `${ordinal(Math.floor((year - 1) / 100) + 1)} c.`;
  return String(year);
}

// First year a dated span could start: "19th c." starts in 1801, "1840s" in 1840.
export function yearSpanStart(year: number, precision?: string | null): number {
  if (precision === "decade") return year - (year % 10);
  if (precision === "century") return Math.floor((year - 1) / 100) * 100 + 1;
  return year;
}

// The song header's date: the written date when it comes first, else the earliest recording year.
export function earliestSongDate(
  yearWritten: number | null | undefined,
  precision: string | null | undefined,
  otherYears: (number | null | undefined)[],
): string | null {
  const others = otherYears.filter((y): y is number => !!y);
  const firstOther = others.length > 0 ? Math.min(...others) : null;
  if (yearWritten && (firstOther == null || yearSpanStart(yearWritten, precision) <= firstOther)) {
    return formatYear(yearWritten, precision);
  }
  return firstOther == null ? null : String(firstOther);
}
