import { describe, expect, it } from "vitest";
import { splitTitleArtist, videoTitleArtist } from "./searchQuery";

describe("splitTitleArtist", () => {
  it("reads Title - Artist with any dash", () => {
    expect(splitTitleArtist("Jolene - Dolly Parton")).toEqual({ title: "Jolene", artist: "Dolly Parton" });
    expect(splitTitleArtist("Jolene – Dolly Parton")).toEqual({ title: "Jolene", artist: "Dolly Parton" });
    expect(splitTitleArtist("Jolene — Dolly Parton")).toEqual({ title: "Jolene", artist: "Dolly Parton" });
  });

  it("reads Title by Artist, splitting at the last 'by'", () => {
    expect(splitTitleArtist("Jolene by Dolly Parton")).toEqual({ title: "Jolene", artist: "Dolly Parton" });
    expect(splitTitleArtist("Stand by Me by Ben E. King")).toEqual({ title: "Stand by Me", artist: "Ben E. King" });
  });

  it("leaves a plain title or a hyphenated word alone", () => {
    expect(splitTitleArtist("Jolene")).toBeNull();
    expect(splitTitleArtist("Ob-La-Di, Ob-La-Da")).toBeNull();
    expect(splitTitleArtist("by")).toBeNull();
  });
});

describe("videoTitleArtist", () => {
  it("reads Artist - Title and drops the video's labels", () => {
    expect(videoTitleArtist("Dolly Parton - Jolene (Official Audio)", "DollyPartonVEVO")).toEqual({ title: "Jolene", artist: "Dolly Parton" });
    expect(videoTitleArtist("a-ha - Take On Me [Official Video] [Remastered in 4K]", "a-ha")).toEqual({ title: "Take On Me", artist: "a-ha" });
  });

  it("takes the channel as the artist when the title doesn't name one", () => {
    expect(videoTitleArtist("Jolene", "Dolly Parton - Topic")).toEqual({ title: "Jolene", artist: "Dolly Parton" });
    expect(videoTitleArtist("Hallelujah (Live)", "Leonard Cohen")).toEqual({ title: "Hallelujah (Live)", artist: "Leonard Cohen" });
  });
});
