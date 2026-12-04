import { artistNamedInTitle, isSameTitle, performerFromChannel, youTubeVideoId } from "@singjam/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { findKnownArtist } from "./songLookup";

export type VideoPerformer = { artist: string | null; channel: string | null };

// Who performs a YouTube video, from its channel and title. `channel` is the
// uploader's name, to offer when the artist can't be told.
export async function youtubePerformer(db: SupabaseClient, url: string, songTitle: string, candidates: string[], writers: string[]): Promise<VideoPerformer> {
  const key = process.env.YOUTUBE_API_KEY;
  const id = youTubeVideoId(url);
  const none = { artist: null, channel: null };
  if (!key || !id) return none;

  const query = new URLSearchParams({ part: "snippet", id, key });
  const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${query}`, {
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) return none;
  const { items } = await response.json();
  const snippet = items?.[0]?.snippet;
  if (!snippet) return none;

  const channel = String(snippet.channelTitle ?? "").trim();
  const topic = / - topic$/i.test(channel);
  const uploader = channel.replace(/ - topic$/i, "").trim() || null;
  const title = String(snippet.title ?? "");
  const artist = await artistOf(db, channel, topic, title, songTitle, candidates, writers);
  return { artist, channel: uploader };
}

async function artistOf(db: SupabaseClient, channel: string, topic: boolean, title: string, songTitle: string, candidates: string[], writers: string[]): Promise<string | null> {
  const known = topic || !channel ? null : await findKnownArtist(db, channel.replace(/(?:vevo|official)$/i, "").trim());
  const performer = performerFromChannel(channel, topic ? [] : [...candidates, ...(known ? [known.name] : [])], writers, title);
  if (performer.kind !== "unclear") return performer.artist;
  if (topic) return null;

  const credit = artistNamedInTitle(title, candidates);
  if (credit) return credit;
  const [left, right, extra] = title.replace(/\s+/g, " ").split(/ [-–—|] /).map((part) => part.trim());
  if (!left || !right || extra) return null;
  // "Song – Name" only names a performer we already have; anything else
  // ("Lyrics", "Piano Cover", "Live in Nashville") would become a junk artist.
  const other = isSameTitle(left, songTitle) ? right : isSameTitle(right, songTitle) ? left : null;
  return other ? (await findKnownArtist(db, other))?.name ?? null : null;
}
