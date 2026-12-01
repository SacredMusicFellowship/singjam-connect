import { describe, expect, it } from "vitest";
import { matchScriptureBooks, parseScriptureRef } from "./scriptureParse";

const passage = (input: string, numbering: "hebrew" | "english" = "english") => {
  const r = parseScriptureRef(input, numbering);
  return r.kind === "passage" ? r.passage : r;
};

describe("matchScriptureBooks", () => {
  it("finds books by name, abbreviation or Hebrew name", () => {
    expect(matchScriptureBooks("ps")).toEqual(["Psalms"]);
    expect(matchScriptureBooks("Psalm")).toEqual(["Psalms"]);
    expect(matchScriptureBooks("1 cor")).toEqual(["1 Corinthians"]);
    expect(matchScriptureBooks("1cor")).toEqual(["1 Corinthians"]);
    expect(matchScriptureBooks("song")).toEqual(["Song of Songs"]);
    expect(matchScriptureBooks("tehillim")).toEqual(["Psalms"]);
    expect(matchScriptureBooks("Sir.")).toEqual(["Sirach"]);
  });
  it("lists every book a start could be, in canonical order", () => {
    expect(matchScriptureBooks("jo")).toEqual(["Joshua", "Job", "Joel", "Jonah", "John"]);
    expect(matchScriptureBooks("1")).toContain("1 Samuel");
    expect(matchScriptureBooks("xyz")).toEqual([]);
  });
});

describe("parseScriptureRef", () => {
  it("reads chapters, verses and ranges", () => {
    expect(passage("Psalm 51:1-2")).toEqual({ book: "Psalms", chapter_start: 51, verse_start: 1, chapter_end: null, verse_end: 2 });
    expect(passage("ps 23")).toEqual({ book: "Psalms", chapter_start: 23, verse_start: null, chapter_end: null, verse_end: null });
    expect(passage("Psalms 113–118")).toEqual({ book: "Psalms", chapter_start: 113, verse_start: null, chapter_end: 118, verse_end: null });
    expect(passage("1 cor 13:4–7")).toEqual({ book: "1 Corinthians", chapter_start: 13, verse_start: 4, chapter_end: null, verse_end: 7 });
    expect(passage("Gen 31:55-32:2")).toEqual({ book: "Genesis", chapter_start: 31, verse_start: 55, chapter_end: 32, verse_end: 2 });
    expect(passage("isa 40.31")).toEqual({ book: "Isaiah", chapter_start: 40, verse_start: 31, chapter_end: null, verse_end: null });
    expect(passage("Isaiah")).toEqual({ book: "Isaiah", chapter_start: null, verse_start: null, chapter_end: null, verse_end: null });
  });
  it("reads a one-chapter book's numbers as verses", () => {
    expect(passage("Jude 3")).toMatchObject({ book: "Jude", chapter_start: 1, verse_start: 3 });
    expect(passage("Obadiah 1-4")).toMatchObject({ book: "Obadiah", chapter_start: 1, verse_start: 1, verse_end: 4 });
  });
  it("checks the passage against the numbering", () => {
    expect(passage("Mal 4:5", "english")).toMatchObject({ book: "Malachi", chapter_start: 4, verse_start: 5 });
    expect(parseScriptureRef("Mal 4:5", "hebrew")).toEqual({ kind: "error", message: "Malachi has 3 chapters.", books: ["Malachi"] });
    expect(parseScriptureRef("Psalm 151", "english")).toMatchObject({ kind: "error", message: "Psalms has 150 chapters in English Bibles." });
    expect(parseScriptureRef("Psalm 23:7", "english")).toMatchObject({ kind: "error", message: "Psalm 23 has 6 verses in English Bibles." });
    expect(parseScriptureRef("Psalm 51:4-2")).toMatchObject({ kind: "error", message: "The range has to end after it starts." });
  });
  it("lists books while the name is still being typed", () => {
    expect(parseScriptureRef("")).toEqual({ kind: "empty" });
    expect(parseScriptureRef("jo")).toEqual({ kind: "books", books: ["Joshua", "Job", "Joel", "Jonah", "John"] });
    expect(parseScriptureRef("jo 3")).toMatchObject({ kind: "error", message: "Which book? Joshua · Job · Joel · Jonah · John" });
    expect(parseScriptureRef("Psalm 51:", "english")).toMatchObject({ kind: "passage" });
    expect(parseScriptureRef("Hezekiah 3")).toMatchObject({ kind: "error", message: "No book of the Bible matches “Hezekiah 3”." });
    expect(parseScriptureRef("Psalm 51:x")).toMatchObject({ kind: "error", message: "Couldn’t read “51:x” as a chapter and verse — try one like 51:1–2." });
  });
  it("stays fast on long or odd input", () => {
    const started = Date.now();
    for (const junk of ["a" + " ".repeat(50_000) + "!", "\t".repeat(50_000), "Psalm " + "1".repeat(50_000), "1 " + "a ".repeat(25_000)]) parseScriptureRef(junk);
    expect(Date.now() - started).toBeLessThan(500);
  });
});
