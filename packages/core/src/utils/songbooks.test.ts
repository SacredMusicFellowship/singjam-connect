import { describe, it, expect } from "vitest";
import { bookPath, collectionRefQualifier, compareEntryOrder, formatCollectionRef } from "./songbooks";

describe("formatCollectionRef", () => {
  it("prefers the hymn number over the page", () => {
    expect(formatCollectionRef({ collection: "Glory to God", number: "1", page: "40" })).toBe("Glory to God #1");
  });
  it("falls back to the page when there's no number", () => {
    expect(formatCollectionRef({ collection: "Rise Up Singing", number: null, page: "240" })).toBe("Rise Up Singing p. 240");
  });
  it("shows just the name when neither is recorded", () => {
    expect(formatCollectionRef({ collection: "Shireinu", number: null, page: null })).toBe("Shireinu");
  });
});

describe("collectionRefQualifier", () => {
  it("names the looser match, and says nothing for an exact one", () => {
    expect(collectionRefQualifier({ via: "song" })).toBeNull();
    expect(collectionRefQualifier({ via: "text" })).toBe("same words");
    expect(collectionRefQualifier({ via: "tune" })).toBe("same tune");
  });
});

describe("compareEntryOrder", () => {
  it("sorts hymn numbers in numeric order, not string order", () => {
    const entries = [{ number: "10", page: null }, { number: "2", page: null }, { number: "1", page: null }];
    expect([...entries].sort(compareEntryOrder).map((e) => e.number)).toEqual(["1", "2", "10"]);
  });
  it("keeps a lettered number after its plain one", () => {
    const entries = [{ number: "23a", page: null }, { number: "23", page: null }];
    expect([...entries].sort(compareEntryOrder).map((e) => e.number)).toEqual(["23", "23a"]);
  });
  it("falls back to the page when there's no number", () => {
    const entries = [{ number: null, page: "100" }, { number: null, page: "12" }];
    expect([...entries].sort(compareEntryOrder).map((e) => e.page)).toEqual(["12", "100"]);
  });
});

describe("bookPath", () => {
  it("links to the book's own page", () => {
    expect(bookPath("glory-to-god")).toBe("/books/glory-to-god");
  });
});
