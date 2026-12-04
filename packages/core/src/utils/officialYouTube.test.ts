import { describe, it, expect } from "vitest";
import { artistNamedInTitle, isOfficialYouTubeUpload, performerFromChannel, youTubeVideoId } from "./officialYouTube";

describe("isOfficialYouTubeUpload", () => {
  it("accepts the artist's Topic, VEVO and own channels", () => {
    expect(isOfficialYouTubeUpload({ title: "Twist And Shout (Remastered 2009)", channelTitle: "The Beatles - Topic" }, "Twist and Shout", "The Beatles")).toBe(true);
    expect(isOfficialYouTubeUpload({ title: "Rick Astley - Never Gonna Give You Up (Official Video)", channelTitle: "RickAstleyVEVO" }, "Never Gonna Give You Up", "Rick Astley")).toBe(true);
    expect(isOfficialYouTubeUpload({ title: "Simon & Garfunkel - The Boxer (Audio)", channelTitle: "Simon & Garfunkel" }, "The Boxer", "Simon & Garfunkel")).toBe(true);
  });

  it("tolerates a leading 'The' on either side", () => {
    expect(isOfficialYouTubeUpload({ title: "Paint It, Black", channelTitle: "Rolling Stones - Topic" }, "Paint It, Black", "The Rolling Stones")).toBe(true);
  });

  it("rejects other channels, even with the right title", () => {
    expect(isOfficialYouTubeUpload({ title: "The Beatles - Yesterday", channelTitle: "Classic Rock Hits" }, "Yesterday", "The Beatles")).toBe(false);
  });

  it("allows extra words around the song's own words", () => {
    expect(isOfficialYouTubeUpload({ title: "Brother (Buddy) Can You Spare a Dime", channelTitle: "Peter, Paul & Mary - Topic" }, "Brother Can You Spare a Dime", "Peter, Paul and Mary")).toBe(true);
  });

  it("rejects videos that don't name the song", () => {
    expect(isOfficialYouTubeUpload({ title: "Hey Jude", channelTitle: "The Beatles - Topic" }, "Yesterday", "The Beatles")).toBe(false);
    expect(isOfficialYouTubeUpload({ title: "Erie Canal", channelTitle: "Pete Seeger - Topic" }, ["Low Bridge", "Erie Canal"], "Pete Seeger")).toBe(true);
    expect(isOfficialYouTubeUpload({ title: "Erie Canal", channelTitle: "Pete Seeger - Topic" }, ["Low Bridge"], "Pete Seeger")).toBe(false);
  });

  it("rejects live, cover and karaoke versions unless the song itself is named that way", () => {
    expect(isOfficialYouTubeUpload({ title: "Ripple (Live at the Fillmore)", channelTitle: "Grateful Dead - Topic" }, "Ripple", "Grateful Dead")).toBe(false);
    expect(isOfficialYouTubeUpload({ title: "This Time Tomorrow (live)", channelTitle: "Annie Eve - Topic" }, "This Time Tomorrow (live)", "Annie Eve")).toBe(true);
  });
});

describe("youTubeVideoId", () => {
  it("pulls the id from the stored watch URL", () => {
    expect(youTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youTubeVideoId(null)).toBeNull();
  });
});

describe("isOfficialYouTubeUpload with an incomplete search result", () => {
  it("isn't official, rather than failing the lookup", () => {
    expect(isOfficialYouTubeUpload({ title: "Everywhere" }, "Everywhere", "Fleetwood Mac")).toBe(false);
  });
});

describe("performerFromChannel", () => {
  const known = ["The Beatles", "Green Day", "Simon & Garfunkel"];

  it("finds an artist we have from their own, Topic or VEVO channel", () => {
    expect(performerFromChannel("Green Day", known)).toEqual({ kind: "known", artist: "Green Day" });
    expect(performerFromChannel("GreenDayVEVO", known)).toEqual({ kind: "known", artist: "Green Day" });
    expect(performerFromChannel("Beatles - Topic", known)).toEqual({ kind: "known", artist: "The Beatles" });
    expect(performerFromChannel("Simon and Garfunkel Official", known)).toEqual({ kind: "known", artist: "Simon & Garfunkel" });
  });

  it("names a new artist from a Topic channel", () => {
    expect(performerFromChannel("Fake Singer - Topic", known)).toEqual({ kind: "new", artist: "Fake Singer" });
  });

  it("names a new artist from a VEVO channel, spelled as the video title spells it", () => {
    expect(performerFromChannel("MaraQuillVEVO", known, [], "Mara Quill - Harbour Hymn (Official Video)")).toEqual({ kind: "new", artist: "Mara Quill" });
    expect(performerFromChannel("MaraQuillVEVO", known, [], "Harbour Hymn")).toEqual({ kind: "new", artist: "Mara Quill" });
    expect(performerFromChannel("VEVO", known)).toEqual({ kind: "unclear", channel: "VEVO" });
  });

  it("leaves any other new channel unclear", () => {
    expect(performerFromChannel("Mara Quill", known, [], "Mara Quill - Harbour Hymn")).toEqual({ kind: "unclear", channel: "Mara Quill" });
  });

  it("doesn't take a song's writer's Topic channel for its performer", () => {
    expect(performerFromChannel("F. Composer - Topic", known, ["Fictional Composer"])).toEqual({ kind: "unclear", channel: "F. Composer - Topic" });
    expect(performerFromChannel("Fictional Composer - Topic", known, ["Fictional Composer"])).toMatchObject({ kind: "unclear" });
    expect(performerFromChannel("Green Day - Topic", known, ["Green Day"])).toEqual({ kind: "known", artist: "Green Day" });
    expect(performerFromChannel("Other Singer - Topic", known, ["Fictional Composer"])).toEqual({ kind: "new", artist: "Other Singer" });
  });

  it("leaves any other channel unclear rather than guessing", () => {
    expect(performerFromChannel("Classic Hymns Channel", known)).toEqual({ kind: "unclear", channel: "Classic Hymns Channel" });
    expect(performerFromChannel("Release - Topic", known)).toEqual({ kind: "unclear", channel: "Release - Topic" });
    expect(performerFromChannel(" - Topic", known)).toMatchObject({ kind: "unclear" });
    expect(performerFromChannel("Various Artists - Topic", known)).toEqual({ kind: "unclear", channel: "Various Artists - Topic" });
  });
});

it("reads a long run of spaces quickly", () => {
  const start = Date.now();
  performerFromChannel("a" + " ".repeat(50_000) + "-", ["Fake Band"]);
  expect(Date.now() - start).toBeLessThan(200);
});

describe("artistNamedInTitle", () => {
  const artists = ["Fake Band", "Pretend Singer", "The Imaginary Choir", "ABBY"];

  it("finds the one artist a fan upload's title names", () => {
    expect(artistNamedInTitle("Fake Band - Test Song (Lyrics)", artists)).toBe("Fake Band");
    expect(artistNamedInTitle("Test Song, PretendSinger (Lyrics)", artists)).toBe("Pretend Singer");
    expect(artistNamedInTitle("Imaginary Choir ~ Test Song (1963)", artists)).toBe("The Imaginary Choir");
  });

  it("needs whole words for short names", () => {
    expect(artistNamedInTitle("Abbyville Test Song", artists)).toBeNull();
    expect(artistNamedInTitle("ABBY - Test Song", artists)).toBe("ABBY");
  });

  it("is null when no artist or two artists are named", () => {
    expect(artistNamedInTitle("Test Song with lyrics", artists)).toBeNull();
    expect(artistNamedInTitle("Fake Band & Pretend Singer - Test Song", artists)).toBeNull();
  });
});
