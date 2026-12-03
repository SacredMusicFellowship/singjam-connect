import { artistNamedInTitle, isSameTitle, performerFromChannel, youTubeVideoId } from "@singjam/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { findKnownArtist } from "./songLookup";

export async function youtubePerformer(db: SupabaseClient, url: string, songTitle: string, candidates: string[], writers: string[]): Promise<string | null> {
  const key = process.env.YOUTUBE_API_KEY;
  const id = youTubeVideoId(url);
  if (!key || !id) return null;

  const query = new URLSearchParams({ part: "snippet", id, key });
  const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${query}`, {
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) return null;
  const { items } = await response.json();
  const snippet = items?.[0]?.snippet;
  if (!snippet) return null;

  const channel = snippet.channelTitle ?? "";
  const topic = / - topic$/i.test(channel.trim());
  const known = topic || !channel ? null : await findKnownArtist(db, channel.replace(/(?:vevo|official)$/i, "").trim());
  const performer = performerFromChannel(channel, topic ? [] : [...candidates, ...(known ? [known.name] : [])], writers);
  if (performer.kind !== "unclear") return performer.artist;
  if (topic) return null;

  const title = String(snippet.title ?? "");
  const credit = artistNamedInTitle(title, candidates);
  if (credit) return credit;
  const [left, right, extra] = title.split(/\s+[-–—|]\s+/).map((part) => part.trim());
  if (!left || !right || extra) return null;
  // "Song – Name" only names a performer we already have; anything else
  // ("Lyrics", "Piano Cover", "Live in Nashville") would become a junk artist.
  const other = isSameTitle(left, songTitle) ? right : isSameTitle(right, songTitle) ? left : null;
  return other ? (await findKnownArtist(db, other))?.name ?? null : null;
}
