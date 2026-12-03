import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockGetUser, mockFindOnSpotify, mockSpotifyTrack, mockFindOnYouTube, mockFindExisting, mockFindKnownArtist, mockFindTextTunes, mockSavedYouTube } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFindOnSpotify: vi.fn(),
  mockSpotifyTrack: vi.fn(),
  mockFindOnYouTube: vi.fn(),
  mockFindExisting: vi.fn(),
  mockFindKnownArtist: vi.fn(),
  mockFindTextTunes: vi.fn(),
  mockSavedYouTube: vi.fn(),
}));

vi.mock("@/lib/songLookup", () => ({
  findOnSpotify: mockFindOnSpotify, spotifyTrack: mockSpotifyTrack, findOnYouTube: mockFindOnYouTube,
  findExistingSong: mockFindExisting, findKnownArtist: mockFindKnownArtist, findTextTunes: mockFindTextTunes, savedYouTube: mockSavedYouTube,
}));
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: vi.fn().mockResolvedValue({ auth: { getUser: mockGetUser } }) }));
vi.mock("@/lib/supabase/bearer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/bearer")>()), supabaseFromBearer: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: vi.fn(() => ({})) }));

import { GET } from "./route";

const lookup = (params: Record<string, string>) => GET(new NextRequest(`http://localhost/api/songs/lookup?${new URLSearchParams(params)}`));
const track = { title: "Harbour Lights", artist: "Mara Quill", spotify_url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", release_year: 2001 };

beforeEach(() => {
  vi.clearAllMocks();
  mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
  mockFindOnSpotify.mockResolvedValue(null);
  mockSpotifyTrack.mockResolvedValue(null);
  mockFindOnYouTube.mockResolvedValue({ youtube_id: "dQw4w9WgXcQ", youtube_official: true });
  mockFindExisting.mockResolvedValue(null);
  mockFindKnownArtist.mockResolvedValue(null);
  mockFindTextTunes.mockResolvedValue(null);
  mockSavedYouTube.mockResolvedValue(null);
});

describe("GET /api/songs/lookup", () => {
  it("previews a YouTube video even when Spotify found the song", async () => {
    mockFindOnSpotify.mockResolvedValue(track);
    const body = await (await lookup({ title: "harbour lights", artist: "Mara Quill" })).json();
    expect(mockFindOnYouTube).toHaveBeenCalledWith("Harbour Lights", "Mara Quill");
    expect(body).toMatchObject({ title: "Harbour Lights", artist: "Mara Quill", spotify_url: track.spotify_url, youtube_id: "dQw4w9WgXcQ" });
  });

  it("falls back to the Spotify preview when the YouTube search finds nothing (quota used up)", async () => {
    mockFindOnSpotify.mockResolvedValue(track);
    mockFindOnYouTube.mockResolvedValue(null);
    const body = await (await lookup({ title: "harbour lights", artist: "Mara Quill" })).json();
    expect(body).toMatchObject({ spotify_url: track.spotify_url, youtube_id: null });
  });

  it("reuses the video a song in the library already has, without searching, and never as its link", async () => {
    mockFindOnSpotify.mockResolvedValue(track);
    mockFindExisting.mockResolvedValue({ id: "s1", slug: "harbour-lights", title: "Harbour Lights", display_artist: "Mara Quill", match: "same" });
    mockSavedYouTube.mockResolvedValue({ youtube_id: "savedVid123", youtube_official: false });
    const body = await (await lookup({ title: "harbour lights", artist: "Mara Quill" })).json();
    expect(mockSavedYouTube).toHaveBeenCalledWith(expect.anything(), "s1");
    expect(mockFindOnYouTube).not.toHaveBeenCalled();
    expect(body).toMatchObject({ youtube_id: "savedVid123", youtube_official: false });
  });

  it("searches YouTube when the song in the library has no video", async () => {
    mockFindExisting.mockResolvedValue({ id: "s1", slug: "harbour-lights", title: "Harbour Lights", display_artist: null, match: "possible" });
    await lookup({ title: "Harbour Lights" });
    expect(mockFindOnYouTube).toHaveBeenCalled();
  });

  it("never makes a track found by its title alone the song's artist: it's only the preview", async () => {
    mockFindOnSpotify.mockResolvedValue({ ...track, artist: "Tobin Reed", byName: false });
    const body = await (await lookup({ title: "harbour lights" })).json();
    expect(mockFindOnSpotify).toHaveBeenCalledWith("harbour lights", "");
    expect(body).toMatchObject({ title: "Harbour Lights", artist: null, spotify_url: track.spotify_url });
    expect(mockFindOnYouTube).toHaveBeenCalledWith("Harbour Lights", "");
  });

  it("takes a writer's own recording when no artist was typed", async () => {
    mockFindOnSpotify.mockImplementation(async (_t: string, name: string) => (name === "Mara Quill" ? { ...track, byName: true } : null));
    const body = await (await lookup({ title: "harbour lights", writers: "Ada Fenn and Mara Quill" })).json();
    expect(mockFindOnSpotify).toHaveBeenCalledWith("harbour lights", "Ada Fenn");
    expect(body).toMatchObject({ artist: "Mara Quill", spotify_url: track.spotify_url });
  });

  it("searches YouTube when Spotify found nothing", async () => {
    const body = await (await lookup({ title: "Harbour Lullaby" })).json();
    expect(mockFindOnYouTube).toHaveBeenCalledWith("Harbour Lullaby", "");
    expect(body).toMatchObject({ youtube_id: "dQw4w9WgXcQ", youtube_official: true });
  });

  it("uses a pasted YouTube link as the preview without searching anything", async () => {
    const body = await (await lookup({ title: "Harbour Lullaby", link: "https://youtu.be/abcdefghijk" })).json();
    expect(mockFindOnYouTube).not.toHaveBeenCalled();
    expect(body).toMatchObject({ youtube_id: "abcdefghijk", youtube_official: false });
  });

  it("reads a pasted Spotify link instead of searching Spotify or YouTube", async () => {
    mockSpotifyTrack.mockResolvedValue(track);
    const body = await (await lookup({ title: "harbour", link: track.spotify_url })).json();
    expect(mockSpotifyTrack).toHaveBeenCalledWith("4uLU6hMCjMI75M1A2tKUQC");
    expect(mockFindOnSpotify).not.toHaveBeenCalled();
    expect(mockFindOnYouTube).not.toHaveBeenCalled();
    expect(body).toMatchObject({ title: "Harbour Lights", artist: "Mara Quill", spotify_url: track.spotify_url });
  });

  it("searches as usual when the link is a score page, not a recording", async () => {
    await lookup({ title: "Harbour Hymn", link: "https://hymnary.org/text/harbour_hymn" });
    expect(mockFindOnSpotify).toHaveBeenCalled();
    expect(mockFindOnYouTube).toHaveBeenCalled();
  });
});
