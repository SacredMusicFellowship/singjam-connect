import { describe, it, expect } from "vitest";
import { songJsonLd } from "./songJsonLd";

const URL = "https://singjam.org/songs/paper-boats";

describe("songJsonLd", () => {
  it("names the songwriters, recordings and genres", () => {
    const ld = songJsonLd(
      {
        title: "Paper Boats",
        year_written: 1971,
        song_composers: [{ people: { name: "Eloise Fairweather" } }],
        song_lyricists: [{ people: { name: "Tom Harrow" } }],
        song_alternate_titles: [{ title: "Little Paper Boats" }],
        song_recording_artists: [
          { year: 1972, artists: { name: "The Paper Moons" } },
          { year: null, artists: { name: "Unknown recording artist" } },
        ],
        song_tags: [
          { context: "general", tags: { name: "Folk", type: "genre" } },
          { context: "general", tags: { name: "Hope", type: "theme" } },
        ] as any,
      },
      URL
    );
    expect(ld).toEqual({
      "@context": "https://schema.org",
      "@type": "MusicComposition",
      name: "Paper Boats",
      url: URL,
      alternateName: ["Little Paper Boats"],
      composer: [{ "@type": "Person", name: "Eloise Fairweather" }],
      lyricist: [{ "@type": "Person", name: "Tom Harrow" }],
      dateCreated: "1971",
      recordedAs: [{ "@type": "MusicRecording", byArtist: { "@type": "MusicGroup", name: "The Paper Moons" }, datePublished: "1972" }],
      genre: ["Folk"],
    });
  });

  it("leaves out what a song doesn't have", () => {
    expect(songJsonLd({ title: "Shalom Chaverim" }, URL)).toEqual({
      "@context": "https://schema.org",
      "@type": "MusicComposition",
      name: "Shalom Chaverim",
      url: URL,
    });
  });
});
