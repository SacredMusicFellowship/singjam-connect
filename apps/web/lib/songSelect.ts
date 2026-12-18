// Everything the song page shows about a song, read once on the server for the
// served HTML and again in the browser to pick up changes since it was cached.
export const SONG_SELECT = `
          id, title, slug, display_artist, byline, byline_origin, first_line, hook, notes, genius_url, chord_chart_url, score_url, translation_url, card, year, year_written, year_written_precision, tonality, meter, vibe, enrichment_started_at, enrichment_finished_at,
          song_composers(people(name, slug)),
          song_lyricists(part, people(name, slug)),
          song_recording_artists(year, position, youtube_url, spotify_url, artists(name, slug)),
          song_alternate_titles(title),
          song_tags(context, tags(name, type, slug)),
          song_productions(productions(name, year, slug)),
          song_sources(corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation, prayer_id, prayers(name, slug)),
          texts(slug, title, year, year_precision, songs(count), text_versions(kind, language, body, license, source, source_url), text_sources(corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation, prayer_id, prayers(name, slug))),
          tunes(name, slug, year, year_precision, tune_credits(role, people(name, slug)), tune_tags(tags(name, type)))
        `;
