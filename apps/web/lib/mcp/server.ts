import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { SET_SONG_NOTE_MAX } from "@singjam/core";
import { addSongsToSet, createSetFor, MAX_SONGS_PER_CALL, myJamInvites, removeSongFromSet, reorderSet, removeFromRepertoire, respondToJamInvite, saveToRepertoire, setJamRsvp, setSongNotes, updateSet, updateSetSong } from "./writeTools";
import { findMusicianMatches, getSet, getSong, myRepertoire, mySets, myUpcomingJams, suggestSongs, upcomingPublicJams, whoKnowsSongsForJam } from "./tools";
import { MAX_PAGE, searchCatalog, songFilterOptions, TAG_FILTERS, type TagFilter } from "./catalog";

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const changes = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const destructive = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false } as const;
const MAX_REPERTOIRE_PAGE = 200;
const songId = z.string().uuid().describe("The song's id");
const nameList = z.array(z.string().trim().min(1).max(120)).max(30).optional();

function asResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

// One server per request: the connector is stateless, so each call carries the member's token.
export function buildMcpServer(db: SupabaseClient, admin: SupabaseClient, userId: string, siteUrl: string) {
  const server = new McpServer(
    { name: "singjam", title: "SingJam", version: "0.1.0" },
    {
      instructions:
        "SingJam is where singers and musicians keep the songs they know and find people to jam with. " +
        "Use these tools to read the signed-in member's repertoire, their sets, their upcoming jams, public jams and official events, who going to a jam knows which songs, musicians who share their songs, a song's details, and songs to learn next, and to search, filter and count the whole song library. " +
        "The member can also ask you to add songs to their repertoire, change or remove them, keep notes on them, RSVP to free jams, answer jam invites, and make and edit sets, including their name and description and each song's key, notes and played mark. " +
        "You can't invite people to jams or message them: give the member the musician's SingJam link instead. " +
        "Only songs already on SingJam can be added: find them with search_songs first. You can't add new songs to SingJam; point the member to the site for that. " +
        "Confirm with the member before removing songs or saying they're not going. " +
        "Don't quote a song's words: link to its page instead, which shows them when they're free to share. " +
        "Ids come from the other tools: a jam_id from my_upcoming_jams, upcoming_public_jams or my_jam_invites; a set_id from my_sets, my_upcoming_jams or create_set; a song_id from search_songs, get_set, my_repertoire or another song list. " +
        "To make a set, call create_set, then add_songs_to_set. To suggest a set list for a jam, who_knows_songs_for_jam shows which songs the people going know. " +
        "For exact search_songs filter values, and for counts across the library (how many songs, the most common genres), use song_filter_options or search_songs' total_count rather than paging through every song. " +
        "my_repertoire comes a page at a time; to find songs in a large repertoire by genre, confidence or other filters, use search_songs with repertoire set to mine, lead, support or learn.",
    },
  );

  server.registerTool(
    "my_upcoming_jams",
    {
      title: "My upcoming jams",
      description: `The jams the member is hosting, co-hosting, going to or waitlisted for in the next 60 days, soonest first, with how many are going and the jam's set if it has one.`,
      annotations: { ...readOnly, title: "My upcoming jams" },
    },
    async () => asResult(await myUpcomingJams(db, userId, siteUrl)),
  );

  server.registerTool(
    "my_repertoire",
    {
      title: "My repertoire",
      description:
        "The songs in the member's repertoire, A–Z, a page at a time, with their confidence (how well they know it), their key, and the song's genres, vibe and year. " +
        "total_count is the whole repertoire; has_more says whether another page follows.",
      inputSchema: {
        limit: z.number().int().min(1).max(MAX_REPERTOIRE_PAGE).default(100).describe(`Songs per page, up to ${MAX_REPERTOIRE_PAGE}`),
        offset: z.number().int().min(0).default(0).describe("How many songs to skip, for the next page"),
      },
      annotations: { ...readOnly, title: "My repertoire" },
    },
    async ({ limit, offset }) => asResult(await myRepertoire(db, siteUrl, limit, offset)),
  );

  server.registerTool(
    "get_set",
    {
      title: "Get a set",
      description: "The songs in a set, in order, with each song's key and notes.",
      inputSchema: { set_id: z.string().uuid().describe("The set's id") },
      annotations: { ...readOnly, title: "Get a set" },
    },
    async ({ set_id }) => asResult(await getSet(db, set_id, siteUrl)),
  );

  server.registerTool(
    "who_knows_songs_for_jam",
    {
      title: "Who going knows which songs",
      description:
        "For a jam, the songs the most people going know, most first, with who can lead and who can support each one, whether the member knows it, and whether it's already in the jam's set. " +
        "Counts and names cover only people going; whether the member knows a song comes from their own repertoire, even before they say they're going.",
      inputSchema: {
        jam_id: z.string().uuid().describe("The jam's id"),
        limit: z.number().int().min(1).max(200).default(50).describe("How many songs to return"),
      },
      annotations: { ...readOnly, title: "Who going knows which songs" },
    },
    async ({ jam_id, limit }) => asResult(await whoKnowsSongsForJam(db, jam_id, limit, siteUrl)),
  );

  server.registerTool(
    "my_sets",
    {
      title: "My sets",
      description: "The sets the member owns or was invited to work on, newest first, with their role in each (owner, co-owner, editor or viewer) and the jam each is for.",
      annotations: { ...readOnly, title: "My sets" },
    },
    async () => asResult(await mySets(db, userId, siteUrl)),
  );

  server.registerTool(
    "get_song",
    {
      title: "Get a song",
      description:
        "A song's details: credits, first line, year, tonality, meter, vibe, tags, notes, links to recordings and charts, how many members know it, and whether the member knows it, in what key, and their own notes.",
      inputSchema: { song: z.string().trim().min(1).max(300).describe("The song's id, its slug, or its singjam.org/songs/ address") },
      annotations: { ...readOnly, title: "Get a song" },
    },
    async ({ song }) => asResult(await getSong(db, userId, song, siteUrl)),
  );

  server.registerTool(
    "upcoming_public_jams",
    {
      title: "Upcoming public jams and events",
      description: "Official events and community jams anyone can join, soonest first, with how many are going, whether they're ticketed (and the lowest price), and the member's RSVP if they have one.",
      inputSchema: { days: z.number().int().min(1).max(180).default(60).describe("How many days ahead to look") },
      annotations: { ...readOnly, title: "Upcoming public jams and events" },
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
      annotations: { ...readOnly, title: "Songs to learn next" },
    },
    async ({ limit, offset }) => asResult(await suggestSongs(db, userId, limit, offset, siteUrl)),
  );

  server.registerTool(
    "search_songs",
    {
      title: "Search songs",
      description:
        "Search and filter the whole SingJam song library. Give a query to search titles, first lines, artists, composers, tunes and tags, filters to narrow the library, or both; with neither it lists every song. " +
        "Within one filter, songs match any of the values; across filters, they must match all of them. Tag filters also match narrower kinds (Folk finds kinds of folk). " +
        "Results come a page at a time: total_count is how many songs match, and has_more is true when there's another page at offset + limit.",
      inputSchema: {
        query: z.string().trim().max(200).optional().describe("What to search for. Leave out to browse by filters, or to list every song"),
        ...Object.fromEntries(
          Object.entries(TAG_FILTERS).map(([key, type]) => [key, nameList.describe(`Song ${type} tags, by name`)]),
        ) as Record<TagFilter, typeof nameList>,
        vibes: nameList.describe("Ballad or Banger"),
        tonalities: nameList.describe("Like Major, Minor, Dorian, Mixolydian or Blues"),
        meters: nameList.describe("Beats in a bar, like 3, 4 or 7, or Free or Irregular"),
        year_from: z.number().int().min(-3000).max(3000).optional().describe("Songs from this year on"),
        year_to: z.number().int().min(-3000).max(3000).optional().describe("Songs up to this year"),
        artists: nameList.describe("Recording artists, by name"),
        composers: nameList.describe("Composers, by name"),
        lyricists: nameList.describe("Lyricists, by name"),
        repertoire: z.enum(["all", "mine", "not_mine", "lead", "support", "learn"]).default("all")
          .describe("all: every song; mine or not_mine: in the member's repertoire or not; lead, support or learn: songs the member marked that way"),
        sort: z.enum(["popularity", "title"]).default("popularity").describe("popularity: most members know it first (a query sorts by best match instead); title: A–Z"),
        limit: z.number().int().min(1).max(MAX_PAGE).default(25).describe("Songs per page"),
        offset: z.number().int().min(0).max(100000).default(0).describe("How many to skip, for the next page"),
      },
      annotations: { ...readOnly, title: "Search songs" },
    },
    async (input) => asResult(await searchCatalog(db, userId, input, siteUrl)),
  );

  server.registerTool(
    "song_filter_options",
    {
      title: "Song library filters and counts",
      description:
        "How many songs SingJam has, and every value the song library can be filtered by (genres, themes, forms, cultures, communities, languages, occasions, modes, rhythms, vibes, tonalities, meters), each with how many songs have it, most first.",
      annotations: { ...readOnly, title: "Song library filters and counts" },
    },
    async () => asResult(await songFilterOptions(db)),
  );

  server.registerTool(
    "save_to_repertoire",
    {
      title: "Add to or update my repertoire",
      description:
        `Adds songs that are already on SingJam to the member's repertoire, or changes how well they know them (lead, support or learn) and their key. Up to ${MAX_SONGS_PER_CALL} songs a call. ` +
        "This can't create new songs.",
      inputSchema: {
        songs: z.array(z.object({
          song_id: songId,
          confidence: z.enum(["lead", "support", "learn"]).describe("lead: can lead it; support: can sing or play along; learn: wants to learn it"),
          key: z.string().nullable().optional().describe("The member's key, like G or Bb. Leave out to keep the saved one; null clears it"),
        })).min(1).max(MAX_SONGS_PER_CALL),
      },
      annotations: { ...destructive, title: "Add to or update my repertoire" },
    },
    async ({ songs }) => asResult(await saveToRepertoire(db, admin, userId, songs, siteUrl)),
  );

  server.registerTool(
    "remove_from_repertoire",
    {
      title: "Remove from my repertoire",
      description: `Removes songs from the member's repertoire, with their notes on them. Up to ${MAX_SONGS_PER_CALL} songs a call.`,
      inputSchema: { song_ids: z.array(songId).min(1).max(MAX_SONGS_PER_CALL) },
      annotations: { ...destructive, title: "Remove from my repertoire" },
    },
    async ({ song_ids }) => asResult(await removeFromRepertoire(admin, userId, song_ids)),
  );

  server.registerTool(
    "set_song_notes",
    {
      title: "Save my notes on a song",
      description: "Replaces the member's private notes on a song in their repertoire. Only they see them. An empty text deletes the notes.",
      inputSchema: { song_id: songId, notes: z.string().max(4000).describe("The whole note, up to 2000 characters") },
      annotations: { ...destructive, title: "Save my notes on a song" },
    },
    async ({ song_id, notes }) => asResult(await setSongNotes(db, admin, userId, song_id, notes)),
  );

  server.registerTool(
    "rsvp_to_jam",
    {
      title: "RSVP to a jam",
      description:
        "Says the member is going to a jam, or no longer going. Works for free jams; for a ticketed event it returns the ticket page instead. " +
        "The host is told, as when RSVPing on the site.",
      inputSchema: {
        jam_id: z.string().uuid().describe("The jam's id"),
        going: z.boolean().describe("true: going; false: not going any more"),
      },
      annotations: { ...destructive, title: "RSVP to a jam" },
    },
    async ({ jam_id, going }) => asResult(await setJamRsvp(db, admin, userId, jam_id, going, siteUrl)),
  );

  server.registerTool(
    "my_jam_invites",
    {
      title: "My jam invites",
      description: "Invites to upcoming jams the member hasn't answered yet, newest first, with who invited them.",
      annotations: { ...readOnly, title: "My jam invites" },
    },
    async () => asResult(await myJamInvites(admin, userId, siteUrl)),
  );

  server.registerTool(
    "respond_to_jam_invite",
    {
      title: "Answer a jam invite",
      description: "Accepts or declines the member's invite to a jam. Accepting RSVPs them. Whoever invited them is told, as on the site.",
      inputSchema: { jam_id: z.string().uuid().describe("The jam's id"), accept: z.boolean().describe("true: accept; false: decline") },
      annotations: { ...changes, title: "Answer a jam invite" },
    },
    async ({ jam_id, accept }) => asResult(await respondToJamInvite(admin, userId, jam_id, accept)),
  );

  server.registerTool(
    "create_set",
    {
      title: "Create a set",
      description:
        "Creates a new, empty set owned by the member. Give a jam_id to make it that jam's set list: only for a jam the member runs, and a jam has one set list.",
      inputSchema: {
        name: z.string().trim().min(1).max(120).describe("The set's name"),
        description: z.string().max(1000).optional(),
        jam_id: z.string().uuid().optional().describe("The id of a jam the member runs, to make this its set list"),
      },
      annotations: { ...changes, idempotentHint: false, title: "Create a set" },
    },
    async (input) => asResult(await createSetFor(admin, userId, input, siteUrl)),
  );

  server.registerTool(
    "update_set",
    {
      title: "Rename a set",
      description: "Changes a set's name or description. Give only what changes. Owners and co-owners only.",
      inputSchema: {
        set_id: z.string().uuid().describe("The set's id"),
        name: z.string().trim().min(1).max(120).optional().describe("The set's new name"),
        description: z.string().max(1000).nullable().optional().describe("The set's new description; null or empty clears it"),
      },
      annotations: { ...destructive, title: "Rename a set" },
    },
    async ({ set_id, ...input }) => asResult(await updateSet(admin, userId, set_id, input, siteUrl)),
  );

  server.registerTool(
    "add_songs_to_set",
    {
      title: "Add songs to a set",
      description: `Adds songs that are already on SingJam to the end of a set the member owns or can edit. Up to ${MAX_SONGS_PER_CALL} songs a call; songs already in the set are skipped. This can't create new songs.`,
      inputSchema: {
        set_id: z.string().uuid().describe("The set's id"),
        song_ids: z.array(songId).min(1).max(MAX_SONGS_PER_CALL),
      },
      annotations: { ...changes, title: "Add songs to a set" },
    },
    async ({ set_id, song_ids }) => asResult(await addSongsToSet(db, admin, userId, set_id, song_ids, siteUrl)),
  );

  server.registerTool(
    "remove_song_from_set",
    {
      title: "Remove a song from a set",
      description: "Removes one song from a set. Owners and co-owners can remove any song; editors only the songs they added.",
      inputSchema: { set_id: z.string().uuid().describe("The set's id"), song_id: songId },
      annotations: { ...destructive, title: "Remove a song from a set" },
    },
    async ({ set_id, song_id }) => asResult(await removeSongFromSet(admin, userId, set_id, song_id)),
  );

  server.registerTool(
    "update_set_song",
    {
      title: "Change a song in a set",
      description:
        "Changes one song in a set: mark it played (or not), set its key, or replace its set notes. Give only what changes. " +
        "Owners and co-owners only.",
      inputSchema: {
        set_id: z.string().uuid().describe("The set's id"),
        song_id: songId,
        played: z.boolean().optional().describe("true: played; false: not played yet"),
        key: z.string().nullable().optional().describe("The set's key for the song, like G or Bb; null clears it"),
        notes: z.string().max(1000).nullable().optional().describe(`The whole set note, up to ${SET_SONG_NOTE_MAX} characters; null or empty clears it`),
      },
      annotations: { ...destructive, title: "Change a song in a set" },
    },
    async ({ set_id, song_id, ...input }) => asResult(await updateSetSong(admin, userId, set_id, song_id, input)),
  );

  server.registerTool(
    "find_musician_matches",
    {
      title: "Musicians who share my songs",
      description:
        "Members who know the most of the same songs as the member, most first, as on SingJam's Find jammers page: their name, neighborhood, singing, instruments, how many songs they share and some of them, shared genres, and a link to their profile. SingJam can't invite or message them from here.",
      inputSchema: { limit: z.number().int().min(1).max(30).default(15).describe("How many musicians to return") },
      annotations: { ...readOnly, title: "Musicians who share my songs" },
    },
    async ({ limit }) => asResult(await findMusicianMatches(db, userId, limit, siteUrl)),
  );

  server.registerTool(
    "reorder_set",
    {
      title: "Reorder a set",
      description: "Puts a set's songs in a new order: list the song_ids in the order wanted. Songs left out keep their order after the ones listed. Owners and co-owners only.",
      inputSchema: { set_id: z.string().uuid().describe("The set's id"), song_ids: z.array(songId).min(1).max(500) },
      annotations: { ...changes, title: "Reorder a set" },
    },
    async ({ set_id, song_ids }) => asResult(await reorderSet(admin, userId, set_id, song_ids)),
  );

  return server;
}
