import { http, HttpResponse } from "msw";
import { recordCall } from "../calls";

// Song lookup and enrichment sources. Defaults return a single invented match (or nothing) so
// flows complete without touching the real services; tests override with server.use() when they
// need a particular answer.
const FAKE_TRACK = {
  id: "mocktrack0000000000001",
  name: "Lanterns Over the Harbor",
  artists: [{ id: "mockartist000000000001", name: "The Paper Moons" }],
  album: { name: "Harbor Lights", release_date: "1974-05-01", images: [] },
  external_urls: { spotify: "https://open.spotify.com/track/mocktrack0000000000001" },
  uri: "spotify:track:mocktrack0000000000001",
};

export const musicHandlers = [
  // Spotify
  http.post("https://accounts.spotify.com/api/token", async ({ request }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ access_token: "mock-spotify-token", token_type: "Bearer", expires_in: 3600 });
  }),
  http.get("https://api.spotify.com/v1/search", async ({ request }) => {
    await recordCall("spotify", request);
    if (new URL(request.url).searchParams.get("type") === "artist") {
      return HttpResponse.json({ artists: { items: [{ id: "mockartist000000000001", name: "The Paper Moons" }], total: 1 } });
    }
    return HttpResponse.json({ tracks: { items: [FAKE_TRACK], total: 1 } });
  }),
  http.get("https://api.spotify.com/v1/tracks/:id", async ({ request, params }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ ...FAKE_TRACK, id: params.id, external_urls: { spotify: `https://open.spotify.com/track/${params.id}` } });
  }),
  http.get("https://api.spotify.com/v1/artists/:id", async ({ request, params }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ id: params.id, name: "The Paper Moons", genres: ["folk", "americana"] });
  }),
  http.get("https://api.spotify.com/v1/me", async ({ request }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ id: "mock-spotify-user", display_name: "SingJam Test" });
  }),
  http.post("https://api.spotify.com/v1/users/:userId/playlists", async ({ request }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ id: "mockplaylist000000000001", external_urls: { spotify: "https://open.spotify.com/playlist/mockplaylist000000000001" } });
  }),
  http.get("https://api.spotify.com/v1/playlists/:id/tracks", async ({ request }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ items: [], next: null, total: 0 });
  }),
  http.all("https://api.spotify.com/v1/playlists/:id/:sub?", async ({ request, params }) => {
    await recordCall("spotify", request);
    return HttpResponse.json({ id: params.id, snapshot_id: "mock-snapshot" });
  }),

  // Genius
  http.get("https://api.genius.com/search", async ({ request }) => {
    await recordCall("genius", request);
    return HttpResponse.json({ meta: { status: 200 }, response: { hits: [] } });
  }),
  http.get("https://api.genius.com/songs/:id", async ({ request, params }) => {
    await recordCall("genius", request);
    return HttpResponse.json({ meta: { status: 200 }, response: { song: { id: Number(params.id), writer_artists: [], song_relationships: [] } } });
  }),

  // MusicBrainz: searches return nothing, lookups return a bare entity.
  http.get("https://musicbrainz.org/ws/2/:entity/:id?", async ({ request, params }) => {
    await recordCall("musicbrainz", request);
    const url = new URL(request.url);
    const entity = String(params.entity);
    if (url.searchParams.has("query") || url.searchParams.has("work")) {
      return HttpResponse.json({ count: 0, offset: 0, [`${entity}s`]: [] });
    }
    return HttpResponse.json({ id: params.id, title: "Lanterns Over the Harbor", relations: [], "artist-credit": [] });
  }),

  // Last.fm
  http.get("https://ws.audioscrobbler.com/2.0/", async ({ request }) => {
    await recordCall("lastfm", request);
    return HttpResponse.json({ toptags: { tag: [{ name: "folk", count: 100 }, { name: "singalong", count: 60 }] } });
  }),

  // SecondHandSongs
  http.get("https://secondhandsongs.com/search/work", async ({ request }) => {
    await recordCall("secondhandsongs", request);
    return HttpResponse.json({ resultPage: [] });
  }),

  // Wikidata
  http.get("https://query.wikidata.org/sparql", async ({ request }) => {
    await recordCall("wikidata", request);
    return HttpResponse.json({ head: { vars: [] }, results: { bindings: [] } });
  }),
  // Wikidata's API: no item matches a search
  http.get("https://www.wikidata.org/w/api.php", async ({ request }) => {
    await recordCall("wikidata", request);
    return HttpResponse.json(new URL(request.url).searchParams.get("action") === "wbsearchentities" ? { search: [] } : { entities: {} });
  }),

  // Sefaria: no prayer is named like a search
  http.get("https://www.sefaria.org/api/name/:name", async ({ request }) => {
    await recordCall("sefaria", request);
    return HttpResponse.json({ is_ref: false, completion_objects: [] });
  }),
  http.get("https://www.sefaria.org/api/v3/texts/:ref", async ({ request }) => {
    await recordCall("sefaria", request);
    return HttpResponse.json({ error: "No text" }, { status: 404 });
  }),

  // National Library of Israel: no record matches a search
  http.get("https://api.nli.org.il/openlibrary/search", async ({ request }) => {
    await recordCall("nli", request);
    return HttpResponse.json([]);
  }),

  // LRCLIB (lyrics)
  http.get("https://lrclib.net/api/search", async ({ request }) => {
    await recordCall("lrclib", request);
    return HttpResponse.json([]);
  }),

  // Wikipedia
  http.get("https://en.wikipedia.org/w/api.php", async ({ request }) => {
    await recordCall("wikipedia", request);
    return HttpResponse.json({ query: { search: [] } });
  }),
  http.get("https://en.wikipedia.org/api/rest_v1/page/summary/:title", async ({ request }) => {
    await recordCall("wikipedia", request);
    return HttpResponse.json({ type: "not_found" }, { status: 404 });
  }),

  // Hymnary.org (CSV search export)
  http.get("https://hymnary.org/search", async ({ request }) => {
    await recordCall("hymnary", request);
    return new HttpResponse("", { headers: { "content-type": "text/csv" } });
  }),
];
