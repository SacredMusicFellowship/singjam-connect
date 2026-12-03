import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { youtubePerformer } from "./youtubePerformer";

const { mockFindKnownArtist } = vi.hoisted(() => ({ mockFindKnownArtist: vi.fn() }));
vi.mock("./songLookup", () => ({ findKnownArtist: mockFindKnownArtist }));

const db = {} as SupabaseClient;
const url = "https://youtu.be/abcdefghijk";

function video(title: string, channelTitle: string) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ items: [{ snippet: { title, channelTitle } }] })));
}

describe("youtubePerformer", () => {
  beforeEach(() => {
    vi.stubEnv("YOUTUBE_API_KEY", "fake");
    mockFindKnownArtist.mockReset().mockResolvedValue(null);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("identifies a performer from their Topic channel", async () => {
    video("Harbour Hymn", "Mara Quill - Topic");
    await expect(youtubePerformer(db, url, "Harbour Hymn", [], [])).resolves.toBe("Mara Quill");
  });

  it("avoids attributing a recording to a composer from a Topic channel", async () => {
    video("Harbour Hymn", "M. Quill - Topic");
    await expect(youtubePerformer(db, url, "Harbour Hymn", [], ["Mara Quill"])).resolves.toBeNull();
  });

  it("recognizes a known artist named alongside the song title", async () => {
    mockFindKnownArtist.mockImplementation(async (_db, name) => (name === "Mara Quill" ? { id: "a1", name: "Mara Quill" } : null));
    video("Harbour Hymn – Mara Quill", "Community archive");
    await expect(youtubePerformer(db, url, "Harbour Hymn", [], [])).resolves.toBe("Mara Quill");
  });

  it("never takes a title suffix as a new performer", async () => {
    video("Harbour Hymn - Piano Cover", "Community archive");
    await expect(youtubePerformer(db, url, "Harbour Hymn", [], [])).resolves.toBeNull();
  });
});
