import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockGetUser, mockFindOnSpotify, mockSpotifyTrack, mockFindOnYouTube, mockFindExisting, mockFindKnownArtist, mockFindTextTunes } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFindOnSpotify: vi.fn(),
  mockSpotifyTrack: vi.fn(),
  mockFindOnYouTube: vi.fn(),
  mockFindExisting: vi.fn(),
  mockFindKnownArtist: vi.fn(),
  mockFindTextTunes: vi.fn(),
}));

vi.mock("@/lib/songLookup", () => ({
  findOnSpotify: mockFindOnSpotify, spotifyTrack: mockSpotifyTrack, findOnYouTube: mockFindOnYouTube,
  findExistingSong: mockFindExisting, findKnownArtist: mockFindKnownArtist, findTextTunes: mockFindTextTunes,
}));
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: vi.fn().mockResolvedValue({ auth: { getUser: mockGetUser } }) }));
vi.mock("@/lib/supabase/bearer", () => ({ supabaseFromBearer: vi.fn() }));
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
});

describe("GET /api/songs/lookup", () => {
  it("makes no YouTube search when Spotify found the song", async () => {
    mockFindOnSpotify.mockResolvedValue(track);
    const body = await (await lookup({ title: "harbour lights", artist: "Mara Quill" })).json();
    expect(mockFindOnYouTube).not.toHaveBeenCalled();
    expect(body).toMatchObject({ title: "Harbour Lights", artist: "Mara Quill", spotify_url: track.spotify_url, youtube_id: null });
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
