import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSet, getSong, myRepertoire, mySets, myUpcomingJams, searchSongs, suggestSongs, upcomingPublicJams, whoKnowsSongsForJam } from "./tools";

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

function asResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

// One server per request: the connector is stateless, so each call carries the member's token.
export function buildMcpServer(db: SupabaseClient, userId: string, siteUrl: string) {
  const server = new McpServer(
    { name: "singjam", title: "SingJam", version: "0.1.0" },
    {
      instructions:
        "SingJam is where singers and musicians keep the songs they know and find people to jam with. " +
        "Use these tools to read the signed-in member's repertoire, their sets, their upcoming jams, public jams and official events, who going to a jam knows which songs, a song's details, and songs to learn next, and to search the song library. " +
        "SingJam doesn't store lyrics: link to a song's page instead of quoting words.",
    },
  );

  server.registerTool(
    "my_upcoming_jams",
    {
      title: "My upcoming jams",
      description: `The jams the member is hosting, co-hosting, going to or waitlisted for in the next 60 days, soonest first, with how many are going and the jam's set if it has one.`,
      annotations: readOnly,
    },
    async () => asResult(await myUpcomingJams(db, userId, siteUrl)),
  );

  server.registerTool(
    "my_repertoire",
    {
      title: "My repertoire",
      description: "Every song in the member's repertoire with their confidence (how well they know it), their key, and the song's genres, vibe, tonality, meter, themes and languages.",
      annotations: readOnly,
    },
    async () => asResult(await myRepertoire(db, siteUrl)),
  );

  server.registerTool(
    "get_set",
    {
      title: "Get a set",
      description: "The songs in a set, in order, with each song's key and notes. Use a set_id from my_sets or my_upcoming_jams.",
      inputSchema: { set_id: z.string().uuid().describe("The set's id") },
      annotations: readOnly,
    },
    async ({ set_id }) => asResult(await getSet(db, set_id, siteUrl)),
  );

  server.registerTool(
    "who_knows_songs_for_jam",
    {
      title: "Who going knows which songs",
      description:
        "For a jam, the songs the most people going know, most first, with who can lead and who can support each one, whether the member knows it, and whether it's already in the jam's set. " +
        "Use it to suggest a set list. Use the jam_id from my_upcoming_jams.",
      inputSchema: {
        jam_id: z.string().uuid().describe("The jam's id"),
        limit: z.number().int().min(1).max(200).default(50).describe("How many songs to return"),
      },
      annotations: readOnly,
    },
    async ({ jam_id, limit }) => asResult(await whoKnowsSongsForJam(db, jam_id, limit, siteUrl)),
  );

  server.registerTool(
    "my_sets",
    {
      title: "My sets",
      description: "The sets the member owns or was invited to work on, newest first, with their role in each (owner, co-owner, editor or viewer) and the jam each is for.",
      annotations: readOnly,
    },
    async () => asResult(await mySets(db, userId, siteUrl)),
  );

  server.registerTool(
    "get_song",
    {
      title: "Get a song",
      description:
        "A song's details: credits, first line, year, tonality, meter, vibe, tags, notes, links to recordings and charts, how many members know it, and whether the member knows it, in what key, and their own notes. " +
        "Pass a song_id from another tool, or the song's SingJam address.",
      inputSchema: { song: z.string().trim().min(1).max(300).describe("The song's id, its slug, or its singjam.org/songs/ address") },
      annotations: readOnly,
    },
    async ({ song }) => asResult(await getSong(db, userId, song, siteUrl)),
  );

  server.registerTool(
    "upcoming_public_jams",
    {
      title: "Upcoming public jams and events",
      description: "Official events and community jams anyone can join, soonest first, with how many are going, whether they're ticketed (and the lowest price), and the member's RSVP if they have one.",
      inputSchema: { days: z.number().int().min(1).max(180).default(60).describe("How many days ahead to look") },
      annotations: readOnly,
    },
    async ({ days }) => asResult(await upcomingPublicJams(db, userId, days, siteUrl)),
  );

  server.registerTool(
    "suggest_songs",
    {
      title: "Songs to learn next",
      description: "Songs the member doesn't know yet that fit what's in their repertoire and that many members know, best first.",
      inputSchema: {
        limit: z.number().int().min(1).max(50).default(20).describe("How many songs to return"),
        offset: z.number().int().min(0).max(1000).default(0).describe("How many to skip, for the next page"),
      },
      annotations: readOnly,
    },
    async ({ limit, offset }) => asResult(await suggestSongs(db, userId, limit, offset, siteUrl)),
  );

  server.registerTool(
    "search_songs",
    {
      title: "Search songs",
      description: "Search the SingJam song library by title, first line, artist, composer, tune or tag.",
      inputSchema: {
        query: z.string().trim().min(1).max(200).describe("What to search for"),
        limit: z.number().int().min(1).max(25).default(10).describe("How many songs to return"),
      },
      annotations: readOnly,
    },
    async ({ query, limit }) => asResult(await searchSongs(db, query, limit, siteUrl)),
  );

  return server;
}
