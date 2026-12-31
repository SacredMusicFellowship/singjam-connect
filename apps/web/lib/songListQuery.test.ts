import { describe, expect, it } from "vitest";
import { isNarrowed, parseSongListQuery, songListSearch } from "./songListQuery";

describe("the song list's address", () => {
  it("round-trips everything the list shows, and keeps other parameters", () => {
    const search = "?filters=open&genre=Folk&genre=R%26B&lang=Welsh&vibe=Ballad&meter=3%2F4&yrMin=1900&sort=title_asc&mine=hide&page=3&size=50";
    const query = parseSongListQuery(search);
    expect([...query.filters.genres]).toEqual(["Folk", "R&B"]);
    expect(query).toMatchObject({ sort: "title_asc", hideMine: true, page: 3, size: 50 });
    expect(query.filters).toMatchObject({ vibe: "Ballad", meter: "3/4", yearMin: "1900", yearMax: "" });
    expect(new URLSearchParams(songListSearch(query, search)).toString().split("&").sort()).toEqual(search.slice(1).split("&").sort());
  });

  it("leaves the address clean when nothing is set", () => {
    expect(songListSearch(parseSongListQuery(""), "")).toBe("");
    expect(isNarrowed(parseSongListQuery("?page=2&size=10&sort=title_asc"))).toBe(false);
    expect(isNarrowed(parseSongListQuery("?mine=hide"))).toBe(true);
  });

  it("ignores values it can't read", () => {
    for (const bad of ["?page=0", "?page=-2", "?page=x", "?page=99999999", "?size=1000", "?sort=constructor", "?yrMin=19e9", "?yrMax=abc", "?genre="]) {
      expect(parseSongListQuery(bad), bad).toEqual(parseSongListQuery(""));
    }
  });
});
