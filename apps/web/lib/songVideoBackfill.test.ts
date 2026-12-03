import { describe, expect, it } from "vitest";
import { planSongVideo, videoMigrationSql, type SongWithVideo } from "./songVideoBackfill";

const known = ["Fake Band", "Pretend Singer", "Imaginary Choir", "Made-Up Trio"];
const song = (versions: SongWithVideo["versions"]): SongWithVideo => ({ id: "00000000-0000-0000-0000-000000000001", title: "Test Song", videoId: "aaaaaaaaaaa", versions });

describe("planSongVideo", () => {
  it("adds a version for a known artist the song doesn't list yet", () => {
    expect(planSongVideo(song([]), { channel: "FakeBandVEVO", title: "Test Song" }, known)).toEqual({ action: "add", artist: "Fake Band", newArtist: false });
  });

  it("names a new artist from a Topic channel", () => {
    expect(planSongVideo(song([]), { channel: "Someone New - Topic", title: "Test Song" }, known)).toEqual({ action: "add", artist: "Someone New", newArtist: true });
  });

  it("doesn't take the song's composer's Topic channel for its performer", () => {
    expect(planSongVideo({ ...song([]), writers: ["Fictional Composer"] }, { channel: "F. Composer - Topic", title: "Test Song" }, known)).toMatchObject({ action: "ask", reason: "unclear channel" });
  });

  it("fills the matching version when it has no video", () => {
    expect(planSongVideo(song([{ artist: "Fake Band", videoId: null }]), { channel: "Fake Band", title: "Test Song" }, known)).toEqual({ action: "fill", artist: "Fake Band" });
  });

  it("drops the song's video when that artist's version already has one", () => {
    expect(planSongVideo(song([{ artist: "Fake Band", videoId: "bbbbbbbbbbb" }]), { channel: "Fake Band - Topic", title: "Test Song" }, known)).toEqual({ action: "drop", reason: "same artist has a video" });
  });

  it("reads the performer from an uploader's title, among the song's versions only", () => {
    const s = song([{ artist: "Fake Band", videoId: "bbbbbbbbbbb" }, { artist: "Pretend Singer", videoId: null }]);
    expect(planSongVideo(s, { channel: "Lyric Uploads 4U", title: "Fake Band - Test Song (Lyrics)" }, known)).toEqual({ action: "drop", reason: "same artist has a video" });
    expect(planSongVideo(s, { channel: "Lyric Uploads 4U", title: "Pretend Singer - Test Song (Lyrics)" }, known)).toEqual({ action: "fill", artist: "Pretend Singer" });
    expect(planSongVideo(s, { channel: "Lyric Uploads 4U", title: "Imaginary Choir - Test Song" }, known)).toMatchObject({ action: "ask", reason: "unclear channel" });
  });

  it("drops a video YouTube no longer serves", () => {
    expect(planSongVideo(song([]), null, known)).toEqual({ action: "drop", reason: "video gone" });
  });

  it("asks about channels that may only re-upload others' records", () => {
    expect(planSongVideo(song([]), { channel: "Best Hymns Ever", title: "Test Song" }, known)).toEqual({ action: "ask", reason: "unclear channel", channel: "Best Hymns Ever" });
  });

  it("asks rather than pass the version cap", () => {
    const full = song(["Pretend Singer", "Imaginary Choir", "Made-Up Trio", "Other Act"].map((artist) => ({ artist, videoId: null })));
    expect(planSongVideo(full, { channel: "Fake Band", title: "Test Song" }, known)).toMatchObject({ action: "ask", reason: "at the version cap", artist: "Fake Band" });
  });
});

describe("videoMigrationSql", () => {
  it("writes only fills and adds, escapes quotes and marks links confirmed", () => {
    const s = song([]);
    const out = videoMigrationSql(
      [
        { song: s, plan: { action: "add", artist: "O'Fake", newArtist: true } },
        { song: { ...s, id: "00000000-0000-0000-0000-000000000002" }, plan: { action: "fill", artist: "Fake Band" } },
        { song: s, plan: { action: "drop", reason: "video gone" } },
      ],
      "-- header",
    );
    expect(out).toContain("'O''Fake'");
    expect(out).toContain("'https://www.youtube.com/watch?v=aaaaaaaaaaa'");
    expect(out.match(/youtube_ok/g)).toHaveLength(2);
    expect(out).toContain("where exists (select 1 from public.songs");
  });
});
