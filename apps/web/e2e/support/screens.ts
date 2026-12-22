import type { PersonaKey } from "@singjam/test-fixtures";
import { refs, scenario } from "../fixtures";
import { unsubscribeLink } from "./supabase";

// Every main screen, and who views it. pages.spec.ts checks each one; the screenshot capture
// photographs each one at phone and desktop size.
export type Screen = { name: string; url: string; as: PersonaKey | "visitor" };

// A songwriter of the first song, so the search shows their page above the songs.
const writer = scenario.people.find((p) => p.id === scenario.songComposers.find((c) => c.song_id === refs.songs[0].id)?.person_id)!;

export const SCREENS: Screen[] = [
  { name: "home-visitor", url: "/", as: "visitor" },
  { name: "sign-in", url: "/auth", as: "visitor" },
  { name: "assistants", url: "/assistants", as: "visitor" },
  { name: "unsubscribe", url: unsubscribeLink(refs.members.member.profile.id, "jams"), as: "visitor" },
  { name: "home", url: "/", as: "member" },
  { name: "jams", url: "/jams", as: "member" },
  { name: "jam", url: `/jam/${refs.jams.officialNext.id}`, as: "member" },
  { name: "jam-community", url: `/jam/${refs.jams.communityUpcoming.id}`, as: "newcomer" },
  { name: "sets", url: "/sets", as: "member" },
  { name: "set", url: `/set/${refs.sets.memberShared.id}`, as: "member" },
  { name: "songs", url: "/songs", as: "member" },
  { name: "search", url: `/search?q=${encodeURIComponent(writer.name.split(" ").pop()!)}`, as: "member" },
  { name: "song", url: `/songs/${refs.songs[0].slug}`, as: "member" },
  { name: "song-ilahi", url: `/songs/${refs.ilahi.slug}`, as: "member" },
  { name: "search-ilahi", url: `/search?q=${encodeURIComponent("Gönül Bahçesinde")}`, as: "member" },
  { name: "search-hymn-settings", url: `/search?q=${encodeURIComponent(refs.hymnSettings[0].title)}`, as: "member" },
  { name: "browse", url: "/browse", as: "visitor" },
  { name: "browse-texts", url: "/texts", as: "visitor" },
  { name: "browse-tunes", url: "/tunes", as: "visitor" },
  { name: "browse-scripture", url: "/scripture", as: "visitor" },
  { name: "text", url: "/texts/lantern-of-the-morning", as: "member" },
  { name: "tune", url: "/tunes/fernhollow", as: "member" },
  { name: "browse-books", url: "/books", as: "visitor" },
  { name: "book", url: "/books/fixture-hymnal", as: "member" },
  { name: "browse-prayers", url: "/prayers", as: "visitor" },
  { name: "prayer", url: "/prayers/te-deum", as: "member" },
  { name: "songwriter-words", url: "/people/ada-whitcombe", as: "member" },
  { name: "friends", url: "/friends", as: "member" },
  { name: "repertoire", url: "/repertoire", as: "member" },
  { name: "repertoire-empty", url: "/repertoire", as: "newcomer" },
  { name: "notifications", url: "/notifications", as: "member" },
  { name: "profile", url: "/profile", as: "member" },
  { name: "account", url: "/account", as: "member" },
  { name: "admin", url: "/admin/songs", as: "admin" },
  { name: "admin-assistant-guide", url: "/admin/assistant-guides/adding-songs", as: "admin" },
];
