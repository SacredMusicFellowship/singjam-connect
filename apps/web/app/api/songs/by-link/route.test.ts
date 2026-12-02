import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockSongWithRecording, mockSpotifyTrack, mockYoutubeVideo } = vi.hoisted(() => ({
  mockSongWithRecording: vi.fn(), mockSpotifyTrack: vi.fn(), mockYoutubeVideo: vi.fn(),
}));
vi.mock("@/lib/songLookup", () => ({ songWithRecording: mockSongWithRecording, spotifyTrack: mockSpotifyTrack, youtubeVideo: mockYoutubeVideo }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: vi.fn(() => ({})) }));

import { GET } from "./route";

const byLink = async (link: string) => {
  const res = await GET(new NextRequest(`http://localhost/api/songs/by-link?${new URLSearchParams({ link })}`));
  return { status: res.status, json: await res.json() };
};

beforeEach(() => {
  vi.clearAllMocks();
  mockSongWithRecording.mockResolvedValue(null);
  mockSpotifyTrack.mockResolvedValue(null);
  mockYoutubeVideo.mockResolvedValue(null);
});

describe("GET /api/songs/by-link", () => {
  it("names a YouTube video's song and artist from its title and channel", async () => {
    mockYoutubeVideo.mockResolvedValue({ title: "Mara Quill - Harbour Lights (Official Video)", channel: "MaraQuillVEVO" });
    const { json } = await byLink("https://youtu.be/dQw4w9WgXcQ");
    expect(json).toEqual({ song: null, title: "Harbour Lights", artist: "Mara Quill", link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
  });

  it("names a Spotify track's song and artist", async () => {
    mockSpotifyTrack.mockResolvedValue({ title: "Harbour Lights", artist: "Mara Quill", spotify_url: "x", release_year: 2001 });
    const { json } = await byLink("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC");
    expect(json).toMatchObject({ song: null, title: "Harbour Lights", artist: "Mara Quill" });
  });

  it("gives the song that already links the recording, by its own title", async () => {
    mockSongWithRecording.mockResolvedValue({ id: "s1", slug: "harbour-lights", title: "Harbour Lights", display_artist: "Mara Quill" });
    mockYoutubeVideo.mockResolvedValue({ title: "harbour lights live 2009", channel: "fan123" });
    const { json } = await byLink("https://youtu.be/dQw4w9WgXcQ");
    expect(json).toMatchObject({ song: { id: "s1" }, title: "Harbour Lights", artist: "Mara Quill" });
  });

  it("refuses anything that isn't a YouTube or Spotify link", async () => {
    expect((await byLink("Harbour Lights")).status).toBe(400);
  });
});
