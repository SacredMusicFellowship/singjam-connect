import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { youtubePerformer } from "./youtubePerformer";

vi.mock("./songLookup", () => ({ findKnownArtist: vi.fn().mockResolvedValue(null) }));

const db = {} as SupabaseClient;
const url = "https://youtu.be/abcdefghijk";

function video(title: string, channelTitle: string) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ items: [{ snippet: { title, channelTitle } }] })));
}

describe("youtubePerformer", () => {
  beforeEach(() => vi.stubEnv("YOUTUBE_API_KEY", "fake"));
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

  it("recognizes a performer named alongside the song title", async () => {
    video("Harbour Hymn – Mara Quill", "Community archive");
    await expect(youtubePerformer(db, url, "Harbour Hymn", [], [])).resolves.toBe("Mara Quill");
  });
});
