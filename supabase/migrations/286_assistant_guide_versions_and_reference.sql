-- Migration 286: assistant guides keep every version, and the parts that copy
-- the database are generated when the guide is read.
--
-- Until now a guide was changed by a migration that replaced its whole body.
-- From here:
--
-- 1. assistant_guides.body holds only the hand-written rules. Ben edits it in
--    the admin panel (/admin/assistant-guides). Every change of body is kept in
--    assistant_guide_versions with a note saying what changed, whoever makes it,
--    so the history git kept isn't lost. Migrations no longer rewrite the body.
--
-- 2. assistant_guide(slug) adds, each time it's read: the version line under
--    the title, a reference (every tag, the allowed values, the keys each
--    function takes) and the list of changes from the version notes. None of
--    those can drift from the database.
--
-- 3. The keys add_song, add_recording, update_song and update_recording accept
--    live in one place, assistant_payload_keys, which both the functions and
--    the reference read.

alter table public.assistant_guides
  add column if not exists version int not null default 1,
  add column if not exists note text,
  add column if not exists updated_by uuid references public.profiles(id) on delete set null;

create table if not exists public.assistant_guide_versions (
  slug     text not null references public.assistant_guides(slug) on delete cascade on update cascade,
  version  int not null,
  body     text,
  note     text not null,
  saved_by uuid references public.profiles(id) on delete set null,
  saved_at timestamptz not null default now(),
  primary key (slug, version)
);
comment on column public.assistant_guide_versions.body is 'Null for versions from before versions were kept (1–4 of adding-songs).';

alter table public.assistant_guide_versions enable row level security;
drop policy if exists "Admins read assistant guide versions" on public.assistant_guide_versions;
create policy "Admins read assistant guide versions" on public.assistant_guide_versions for select
  using (exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'));

grant select on public.assistant_guide_versions to anon;
grant select, insert, update, delete on public.assistant_guide_versions to authenticated;
grant select, insert, update, delete on public.assistant_guide_versions to service_role;
select public.block_connector_writes('public.assistant_guide_versions');

-- The history of adding-songs so far, from its list of changes.
insert into public.assistant_guide_versions (slug, version, body, note, saved_at) values
  ('adding-songs', 1, null, 'First version.', '2026-12-11 12:00-05'),
  ('adding-songs', 2, null, 'Look for a first line and hook on every song.
A language tag is required.
The song''s id is generated first and the read-back looks it up by id.', '2026-12-11 12:00-05'),
  ('adding-songs', 3, null, 'The guide now lives in the database (`assistant_guide`).
Songs are added with `add_song` instead of a pasted block, and retries reuse the same id.
Covers are added to the existing song with `add_recording`.
New song identity rules (covers, variants, when to ask).
Two-source rule for the first line and hook.
Chord charts.
Every column explained.
`search_songs` and alternate titles described accurately.
What may be created is spelled out.', '2026-12-11 12:00-05'),
  ('adding-songs', 4, null, 'Songs are corrected with `update_song` and `update_recording` (new section 8), after Ben has seen the old and new values.
The Spotify connector can hide an artist''s own tracks.
The read-back shows every field you can change, and each recording''s links.', '2026-12-11 14:00-05')
on conflict do nothing;

update public.assistant_guides
set body = $guide$# Adding a song to SingJam through Supabase

**Read this guide word for word over Supabase:** `select public.assistant_guide('adding-songs');` A web page or fetch tool may give you a summary instead. The web copy at https://singjam.org/assistants/adding-songs.md comes from the same database row.

This guide is for an AI assistant (ChatGPT, Claude or another) that Ben has given SQL access to the SingJam Supabase project, when he asks it to add a song or correct one. Follow it exactly. When it and your own judgement disagree, follow the guide and tell Ben. Ben supervises the first song you add this way.

You add a song with one function call, `public.add_song(payload)`. It does the database work and the checks. Your job is the research: is the song already there, and what can you verify about it? To correct a song that's already there, see section 8.

## 1. What adding through Supabase skips

The add form on singjam.org runs an automatic fill after it saves a song. Two models and several free sources (MusicBrainz, LRCLIB, Hymnary, Wikipedia, Wikidata, Genius, Sefaria) fill empty fields where two sources agree. **The fill never runs for a song added through Supabase**, and nothing can start it from SQL. Everything the song shows is what you saved.

These still happen on their own:
- The song's web address (slug), built from title, writers and music culture.
- An hourly check of YouTube links, which also searches for an official video when a recording has none.
- A web search for the first line, once the song is added to a set.

“Suggest improvements” in the song editor runs the fill's sources as a review and saves nothing until an editor ticks what to apply. Ben runs it after you (section 7).

## 2. Is it a new song?

Search first, with the title and any other names the song goes by:

```sql
select song_id, title, display_artist, slug, aka, first_line, composers, recording_artists, year
from public.search_songs('Everlong', 25);
```

`search_songs(q text, limit_n int)` returns about 28 columns; these are the useful ones. `aka` holds the song's alternate titles (the `song_alternate_titles` table). It doesn't return the hook. To compare hooks, read them from `songs` by id: `select id, hook from public.songs where id in (…);`

**Same song = same core text and tune lineage, whoever performs it.** These are not evidence of a different song: starting on a different verse, added or dropped verses, small oral-tradition wording changes, a different key or arrangement, an added translator or adapter credit. Compare the chorus or hook and the text overall, not just the opening line.

- **Cover** (same words and tune, new performer): don't add a song. Add the recording to the existing song with `add_recording` (section 5), if the song has fewer than 4. If it's full, tell Ben.
- **Variant** (folk or oral version, different verse order, minor wording): the same song. Don't add it.
- **Different song:** an unrelated text that shares a title, or new words set to an existing tune (name the tune in the notes). Add it with `"different_song": true`.
- **Stop and ask Ben** (catalogue decisions):
  - translations: a separate song or the same one?
  - one text with many melodies: Lecha Dodi, Adon Olam, psalm settings, hymn texts sung to several tunes;
  - substantially modernized hymn texts;
  - medleys;
  - Sufi zikr and chants whose verses change from performance to performance;
  - a new recording that would replace the best-known one and change the first line.

## 3. The payload

`add_song` takes one JSON object. It refuses keys it doesn't know, so a typo fails loudly instead of being ignored.

| Key | Required? | Value |
|---|---|---|
| `id` | yes | A UUID you got from `select gen_random_uuid()` (section 5) |
| `submitter` | yes | `"bkramarz"`, Ben's username. It must belong to an admin |
| `title` | yes | The title as the song is usually printed |
| `tags` | yes | List of `{"type", "name"}`, optionally `"context"`. Must include at least one `genre` and one `language` |
| `recordings` | usually | Up to 4 `{"artist", "year", "youtube_url", "spotify_url"}`, best known first. Leave it out only for a traditional song with no recording to point to |
| `composers`, `lyricists` | no | Lists of names |
| `first_line`, `hook` | no, but always look | One line each (section 4) |
| `year_written` | no | Year the song was written, from a source |
| `year_written_precision` | no | `exact` (the default), `circa`, `decade` or `century`, when the source gives only that |
| `notes`, `notes_source` | no | Notes in your own words; `notes_source` is `"wikipedia"` when they come from Wikipedia, otherwise leave it out |
| `alternate_titles` | no | Other names the song goes by (search matches them) |
| `chord_chart_url` | no, but always look | An Ultimate Guitar chart link (section 4) |
| `genius_url` | no | The song's Genius lyrics page, if it's for this version |
| `score_url` | no | A score on Dil Beyti, Hymnary, IMSLP, CPDL or MuseScore |
| `translation_url` | no | A translation of the words elsewhere, for a song not sung in English |
| `tonality`, `meter`, `vibe` | no | `tonality`: `Major`, `Minor`, `Dorian`… `meter`: `4`, `3`, `5`, `7`, `9`, `11`, `Free` or `Irregular`. `vibe`: `Banger` or `Ballad` |
| `different_song` | no | `true` only after deciding in section 2 that a same-titled song is a different song |

**Leave alone** (not in the payload): `year` (an old field, not used for new songs), `card_line` (the card picks its own line), `known_by_recording` (old field), `needs_review` (retired), `chord_chart_pending` (see chord charts below), and `text_id`/`tune_id`. Those two link a hymn to its shared text and tune pages (66 songs have them). Linking them is Ben's job in the song editor, so mention it in the handoff for a hymn.

## 4. Rules for each part

### Credits

- Credit a writer only when two sources agree, or one respected songbook or reference names them (Rise Up Singing, Open Siddur, Hymnary). Streaming metadata alone (Spotify, Deezer, Shazam, AllMusic) isn't enough. Otherwise leave credits empty.
- **Words and tune are separate questions.** A traditional tune with known words: composer `Traditional`, lyricist the named writer. Known music for traditional words: the reverse. Both traditional: `Traditional` for both. Unknown is not traditional: leave it empty.
- Translated or paraphrased words: credit the original author and the translator as lyricists (Silent Night: Joseph Mohr and John Freeman Young).
- An arranger of a traditional tune is not its composer (Kingsfold arr. Vaughan Williams: composer `Traditional`).
- A song built on an older melody or poem credits only its own writers. Mention the older source in the notes.
- Names are matched to existing people regardless of case, and a new person is created only when there's no match. Spell names in full, as a reference work does.

### Recordings

- At most 4, best known first. The first one sets the song's artist line.
- `year` is the original release year of that recording, from a source you can name. A compilation's or reissue's date doesn't count, and neither does a date that could belong to a re-recording. If in doubt, leave it out.
- `youtube_url`: the artist's official upload (`https://www.youtube.com/watch?v=…`), or leave it out and the hourly check searches. `spotify_url`: the track link (`https://open.spotify.com/track/…`).
- The Spotify connector can hide an artist's own tracks for licensing reasons, so a track missing from it may still be on Spotify. Look it up with web search or ask Ben for the link.

### Tags

- Use only names listed for that type under “Tags” in the reference at the end of this guide, spelled exactly. An unknown name is refused; tags are never created.
- **Most specific only.** Never a tag together with its parent or any ancestor (Romance, not Love and Romance; Sephardi, not Jewish and Sephardi; Contemporary Jewish, not Sacred and Contemporary Jewish). `add_song` refuses that.
- Never use a heading: genres `Gospel`, `Stage & Screen`; occasions `Christian year`, `Gatherings`, `Jewish holidays`, `Life events`, `Seasons and holidays`; communities `Anabaptist`, `Jewish movements`.
- At most 3 tags per type. Tag the song as people know it, usually from its best-known recording.
- `context` is `general` (the default), unless words and tune come from different places: then each culture gets `lyrics` or `music` (Joy to the World: English `lyrics`, American `music`). The `music` culture becomes part of the song's web address.
- Culture is where the song comes from. A community is the faith group that sings it as its own: a hymn sung across churches is `Christian`, and one sung across Jewish communities is `Jewish`.
- A carol that hymnals print gets both the Carol and Hymn forms. Stage & Screen genres only for a song written for that show or film.

### First line and hook

You can't listen to recordings, and a fetch tool may not give you lyrics word for word. So:
- Look for both on every song. Each one is checked and saved on its own.
- Save a line only if it appears with the same wording in **at least two independent sources tied to the version you're adding**: search snippets from lyrics sites, the official lyric video's description, Hymnary for a hymn's usual text.
- `first_line` is the first sung line. For a folk variant, leave it blank unless a source matches that recording.
- `hook` is the line people sing along to, usually from the chorus. Leave it blank if sources disagree on the chorus. Use the title as the hook only when sources confirm it's sung that way.
- One line at most per field. These are the only place lyrics go: never in notes.
- List every blank and its reason in the handoff.

### Chord chart

- Look on every song for the highest-rated Ultimate Guitar **community** chart of the version you're adding. Never an “Official” tab: those need a paid membership.
- If Ben has his own chart (`ultimate-guitar.com/user/tab/view/…`), use that instead.
- Leave it out if you can't confirm the chart is for this song and version, or can't see its rating. Ultimate Guitar pages may not open for you. If so, say so in the handoff.
- `add_song` records the chart as approved by Ben, as when an editor sets it in the song editor. `chord_chart_pending` stays false: it means a live chart nobody else has reviewed yet, which readers see as “unreviewed”.

### Notes

- Two or three plain sentences in your own words, drawn from one source. No lyrics.
- `notes_source` is `"wikipedia"` when the notes come from Wikipedia, otherwise leave it out. (`"ai"` marks notes the automatic fill wrote: don't use it.)

## 5. Add the song

**First get an id.** This is its own call:

```sql
select gen_random_uuid() as new_song_id;
```

**Then call `add_song` with that id.** All of it saves or none of it does:

```sql
select public.add_song($json${
  "id": "00000000-0000-0000-0000-000000000000",
  "submitter": "bkramarz",
  "title": "Everlong",
  "first_line": "Hello, I've waited here for you",
  "hook": "If everything could ever feel this real forever",
  "year_written": 1996,
  "notes": "Foo Fighters released \"Everlong\" in August 1997 as the second single from The Colour and the Shape. Dave Grohl wrote it in late 1996.",
  "notes_source": "wikipedia",
  "composers": ["Dave Grohl"],
  "lyricists": ["Dave Grohl"],
  "recordings": [
    {"artist": "Foo Fighters", "year": 1997,
     "youtube_url": "https://www.youtube.com/watch?v=eBG7P-K-r1Y",
     "spotify_url": "https://open.spotify.com/track/5UWwZ5lm5PKu6eKsHAGxOk"}
  ],
  "chord_chart_url": "https://tabs.ultimate-guitar.com/tab/foo-fighters/everlong-chords-871948",
  "tags": [
    {"type": "genre", "name": "Alternative Rock"},
    {"type": "language", "name": "English"},
    {"type": "culture", "name": "American"},
    {"type": "theme", "name": "Romance"},
    {"type": "theme", "name": "Longing"}
  ]
}$json$::jsonb) as song_id;
```

Everlong is already in the catalogue, so this example stops at the duplicate check. `$json$…$json$` quoting means apostrophes in the text need no escaping.

It returns the song's id. It refuses, saving nothing, when:
- the submitter isn't an admin;
- a song with the same title or alternate title exists and `different_song` isn't `true`;
- a tag doesn't exist, a tag is set with its parent, a type has more than 3 tags, or there's no genre or language;
- there are more than 4 recordings;
- the payload has a key it doesn't know, or a chord chart link isn't on Ultimate Guitar.

### A recording for a song that's already there

For a cover (section 2), add the recording to the existing song by its `song_id` from `search_songs`:

```sql
select public.add_recording($json${
  "song_id": "00000000-0000-0000-0000-000000000000",
  "submitter": "bkramarz",
  "artist": "Johnny Cash",
  "year": 2002,
  "youtube_url": "https://www.youtube.com/watch?v=…",
  "spotify_url": "https://open.spotify.com/track/…"
}$json$::jsonb);
```

Only `song_id`, `submitter` and `artist` are required. The recording goes after the song's existing ones; it never replaces the best-known one. The recording rules in section 4 apply. It returns `{"position": n, "added": true}`. If that artist is already on the song, it returns `"added": false` and changes nothing, so a retry never adds the recording twice. It refuses a song that already has 4 recordings, a song id that doesn't exist, a submitter who isn't an admin, and keys it doesn't know. Read it back with section 6's query, using the song's id.

**Retries.** If a call fails, fix what the error names and call again with the same id. If a call seemed to fail (a timeout, a lost connection), call again with the same payload: if the first call had saved the song, `add_song` returns the same id and changes nothing. A different title under that id is refused. Never generate a new id for the same song.

## 6. Read it back

A separate call, by id. Never look a new song up by title: two songs can share one.

```sql
select 'https://singjam.org/songs/' || s.slug as url,
       'https://singjam.org/admin/songs/' || s.id as editor,
       s.id, s.title, s.display_artist, s.first_line, s.hook, s.year_written, s.year_written_precision, s.notes, s.notes_source,
       s.chord_chart_url, s.genius_url, s.score_url, s.translation_url, s.tonality, s.meter, s.vibe, s.updated_at, p.username as added_by,
       (select string_agg(x.name, ', ') from public.song_composers c join public.people x on x.id = c.person_id where c.song_id = s.id) as composers,
       (select string_agg(x.name, ', ') from public.song_lyricists c join public.people x on x.id = c.person_id where c.song_id = s.id) as lyricists,
       (select string_agg(a.name || coalesce(' (' || r.year || ')', '') || coalesce(' ' || r.youtube_url, '') || coalesce(' ' || r.spotify_url, ''), '; ' order by r.position)
          from public.song_recording_artists r join public.artists a on a.id = r.artist_id where r.song_id = s.id) as recordings,
       (select string_agg(t.type || ': ' || t.name || case when st.context <> 'general' then ' (' || st.context || ')' else '' end, ', ' order by t.type, t.name)
          from public.song_tags st join public.tags t on t.id = st.tag_id where st.song_id = s.id) as tags,
       (select string_agg(title, '; ') from public.song_alternate_titles where song_id = s.id) as alternate_titles
from public.songs s left join public.profiles p on p.id = s.submitted_by
where s.id = '00000000-0000-0000-0000-000000000000';
```

It should return one row, with `added_by` = `bkramarz`. Check that everything is exactly what you meant to save.

## 7. Hand it to Ben

Tell Ben:
- the song's link and the editor link;
- where each saved fact came from;
- every field you left blank and why (first line, hook, chord chart, writers, years);
- for a hymn, that its shared text and tune aren't linked;
- that “Suggest improvements” in the editor will propose what the automatic fill would have found (about 5¢).

## 8. Correcting a song

When Ben asks you to correct or fill in a song that's already there, use `update_song` for the song and `update_recording` for one of its recordings. Never write the change as your own SQL.

1. Find the song's id with `search_songs`, then read it with section 6's query.
2. Show Ben each field you'd change: its current value, the new one, and where the new one comes from. Wait for his OK.
3. Call the function with only the keys you're changing.
4. Read the song back by id (section 6).
5. Tell Ben what changed, using the function's result, and where each value came from.

The evidence rules in section 4 apply to every new value, with one exception: a value Ben gives you is its own source.

### update_song

```sql
select public.update_song($json${
  "song_id": "00000000-0000-0000-0000-000000000000",
  "submitter": "bkramarz",
  "first_line": "…",
  "hook": null,
  "add_composers": ["…"],
  "remove_tags": [{"type": "mood", "name": "…"}],
  "add_tags": [{"type": "mood", "name": "…"}]
}$json$::jsonb);
```

- `song_id` and `submitter` are required.
- Fields you can set: `title`, `first_line`, `hook`, `year_written`, `year_written_precision`, `notes`, `notes_source`, `chord_chart_url`, `genius_url`, `score_url`, `translation_url`, `tonality`, `meter`, `vibe`. A key you include sets the field; `null` clears it; a key you leave out isn't touched. `title` can't be cleared, and clearing `year_written_precision` sets it back to `exact`.
- Changing `notes` clears `notes_source` unless you send `notes_source` in the same call.
- A `chord_chart_url` you set counts as approved by Ben, as in the song editor. The rules in section 4 apply.
- Lists never get replaced whole. Use `add_composers` / `remove_composers`, `add_lyricists` / `remove_lyricists`, `add_alternate_titles` / `remove_alternate_titles` and `add_tags` / `remove_tags`. Removing runs before adding, so you can swap one tag for another in one call.
  - Names match without regard to case. Adding someone who's already there changes nothing. Removing someone who isn't there is refused, so a misspelt name doesn't pass silently.
  - A tag is `{"type", "name", "context"}`. When you add one, `context` defaults to `general`. When you remove one without a `context`, it comes off in every context.
  - If any tag changes, the tag rules are checked again: a genre and a language are still required, at most 3 per type, and no tag together with its parent.
- It returns `{"song_id": …, "changes": {…}}`. A field shows as `{"old": …, "new": …}` and a list as `{"added": […], "removed": […]}`. An empty `changes` means nothing was different.
- Changing the title or the credits can change the song's link. The old link keeps redirecting.

### update_recording

```sql
select public.update_recording($json${
  "song_id": "00000000-0000-0000-0000-000000000000",
  "submitter": "bkramarz",
  "artist": "…",
  "spotify_url": "https://open.spotify.com/track/…"
}$json$::jsonb);
```

- `song_id`, `submitter` and `artist` are required. `artist` picks the recording (case doesn't matter). A recording that isn't on the song is refused; add it with `add_recording`.
- You can set `year`, `youtube_url` and `spotify_url` (`null` clears). Links must be a YouTube video or a Spotify track. They're saved in the app's standard form, so share links and `?si=` tails are fine.
- `"make_primary": true` moves the recording to the front and makes its artist the song's artist line. Do this only when Ben agrees it's the best-known recording.
- It returns `{"song_id", "artist", "changes"}` like `update_song`.

Both functions refuse a submitter who isn't an admin, unknown keys, and a song id that doesn't exist. If any part fails, nothing is saved.

## 9. What you may and may not change

**Allowed:**
- Calling `add_song`, which adds one song with its recordings, credits, tags, alternate titles and chart.
- Calling `add_recording`, which adds one recording to an existing song.
- Calling `update_song` and `update_recording` to correct a song, after Ben has seen the old and new values and said OK (section 8).
- `add_song`, `add_recording` and `update_song` also create `artists` and `people` rows when a name isn't there yet.
- Reading any song table.

**Never:**
- Delete anything.
- Write SQL that inserts or updates rows yourself instead of calling these four functions.
- Create tags, hymn texts or tunes.
- Read or change jams, profiles (beyond what `add_song` does), tickets or anything else outside songs.
- Put lyrics in notes, or credit a writer from a single streaming service.

## 10. What was checked

- The Supabase connection runs as `postgres`, the admin role. It bypasses row-level security and the read-only block on SingJam's own connector, so section 9 is the guard.
- The Supabase SQL tool shows rows only: no `raise notice` messages. With several statements in one call, it returns only the last one's rows. A value from `select gen_random_uuid()` can be reused in a later call.
- `add_song`, `add_recording`, `update_song`, `update_recording` and `assistant_guide` are covered by automated tests on a local database with fake data: a full add and read-back, each refusal listed in section 5, retries, two songs with one title, recordings added to an existing song, and corrections: set, clear and leave alone, list changes, the tag rules after a change, link checks and moving a recording to the front.
- The version line at the top, the reference at the end and the list of changes are generated from the database each time the guide is read. Ben edits the rest at singjam.org/admin/assistant-guides.
- There's no song-edit history table, so the correction functions don't write one. They set the song's `updated_at`.
- ChatGPT's Supabase connection wasn't tested directly. These checks were made through Supabase's own SQL tool as Claude uses it.
$guide$,
    version = 5,
    note = 'The version line, the reference (tags, allowed values, the keys each function takes) and this list are generated from the database, so they''re always current.
The rules are edited in the admin panel, and every version is kept.',
    updated_at = now()
where slug = 'adding-songs';

insert into public.assistant_guide_versions (slug, version, body, note, saved_by, saved_at)
select slug, version, body, note, updated_by, updated_at from public.assistant_guides where slug = 'adding-songs'
on conflict do nothing;

-- A new body needs a new note, and becomes the next version. Whoever saves it
-- is recorded: the admin panel passes updated_by, and SQL run as a signed-in
-- user records them.
create or replace function public.assistant_guides_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
    new.note := coalesce(nullif(trim(new.note), ''), 'First version.');
    new.updated_at := now();
    return new;
  end if;
  if new.body is not distinct from old.body then
    new.version := old.version;
    return new;
  end if;
  if nullif(trim(new.note), '') is null or new.note is not distinct from old.note then
    raise exception 'Say what changed: set note in the same update as body.';
  end if;
  new.version := old.version + 1;
  new.updated_at := now();
  if new.updated_by is not distinct from old.updated_by then new.updated_by := auth.uid(); end if;
  return new;
end;
$$;

create or replace function public.assistant_guides_keep_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.version <> old.version then
    insert into public.assistant_guide_versions (slug, version, body, note, saved_by, saved_at)
    values (new.slug, new.version, new.body, new.note, new.updated_by, new.updated_at);
  end if;
  return null;
end;
$$;
revoke all on function public.assistant_guides_keep_version() from public, anon, authenticated;

drop trigger if exists assistant_guides_version on public.assistant_guides;
create trigger assistant_guides_version before insert or update on public.assistant_guides
  for each row execute function public.assistant_guides_version();
drop trigger if exists assistant_guides_keep_version on public.assistant_guides;
create trigger assistant_guides_keep_version after insert or update on public.assistant_guides
  for each row execute function public.assistant_guides_keep_version();

create or replace function public.assistant_payload_keys(p_name text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_name
    when 'add_song' then array[
      'id', 'submitter', 'title', 'first_line', 'hook', 'year_written', 'year_written_precision',
      'notes', 'notes_source', 'composers', 'lyricists', 'recordings', 'tags', 'alternate_titles',
      'chord_chart_url', 'genius_url', 'score_url', 'translation_url', 'tonality', 'meter', 'vibe',
      'different_song']
    when 'recording' then array['artist', 'year', 'youtube_url', 'spotify_url']
    when 'tag' then array['type', 'name', 'context']
    when 'add_recording' then array['song_id', 'submitter', 'artist', 'year', 'youtube_url', 'spotify_url']
    when 'update_song.fields' then array[
      'title', 'first_line', 'hook', 'year_written', 'year_written_precision', 'notes', 'notes_source',
      'chord_chart_url', 'genius_url', 'score_url', 'translation_url', 'tonality', 'meter', 'vibe']
    when 'update_song.lists' then array[
      'add_composers', 'remove_composers', 'add_lyricists', 'remove_lyricists',
      'add_alternate_titles', 'remove_alternate_titles', 'add_tags', 'remove_tags']
    when 'update_recording' then array['song_id', 'submitter', 'artist', 'year', 'youtube_url', 'spotify_url', 'make_primary']
  end;
$$;
revoke all on function public.assistant_payload_keys(text) from public, anon, authenticated;
grant execute on function public.assistant_payload_keys(text) to service_role;

create or replace function public.add_song(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  song_keys constant text[] := public.assistant_payload_keys('add_song');
  recording_keys constant text[] := public.assistant_payload_keys('recording');
  tag_keys constant text[] := public.assistant_payload_keys('tag');
  v_id uuid;
  v_title text;
  v_existing text;
  v_submitter uuid;
  v_chart text;
  v_notes text;
  v_display_artist text;
  v_key text;
  v_item jsonb;
  v_name text;
  v_ref uuid;
  v_pos int := 0;
begin
  if public.is_connector_token() then
    raise exception 'Connected apps can''t add songs.' using errcode = '42501';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'The payload must be a JSON object.';
  end if;
  for v_key in select jsonb_object_keys(payload) loop
    if not v_key = any (song_keys) then raise exception 'Unknown key "%".', v_key; end if;
  end loop;

  v_id := nullif(trim(payload->>'id'), '')::uuid;
  if v_id is null then raise exception 'id is required: get one with select gen_random_uuid().'; end if;
  v_title := nullif(trim(payload->>'title'), '');
  if v_title is null then raise exception 'title is required.'; end if;

  -- A retry of a call that already saved: same id, same title.
  select title into v_existing from public.songs where id = v_id;
  if found then
    if v_existing = v_title then return v_id; end if;
    raise exception 'Song % already exists, titled "%". Use a new id for a different song.', v_id, v_existing;
  end if;

  select id into v_submitter from public.profiles where username = payload->>'submitter' and role = 'admin';
  if v_submitter is null then raise exception 'submitter must be the username of an admin.'; end if;

  if not coalesce((payload->>'different_song')::boolean, false) and exists (
    select 1 from public.search_songs(v_title, 25) s
    where lower(s.title) = lower(v_title) or lower(v_title) = any (select lower(a) from unnest(s.aka) a)
  ) then
    raise exception 'A song titled "%" is already in the catalogue. Check it before adding another (different_song: true).', v_title;
  end if;

  if jsonb_array_length(coalesce(payload->'recordings', '[]'::jsonb)) > 4 then
    raise exception 'At most 4 recordings.';
  end if;

  v_chart := nullif(trim(payload->>'chord_chart_url'), '');
  if v_chart is not null and v_chart !~* '^https?://([a-z0-9-]+\.)*ultimate-guitar\.com/.+' then
    raise exception 'chord_chart_url must be an Ultimate Guitar link.';
  end if;

  -- The song's artist line is its first recording's artist, spelled as we have it.
  v_name := nullif(trim(payload->'recordings'->0->>'artist'), '');
  if v_name is not null then
    select name into v_display_artist from public.artists where lower(name) = lower(v_name) order by name limit 1;
    v_display_artist := coalesce(v_display_artist, v_name);
  end if;

  v_notes := nullif(trim(payload->>'notes'), '');
  insert into public.songs (
    id, title, display_artist, first_line, hook, year_written, year_written_precision, notes, notes_source,
    chord_chart_url, genius_url, score_url, translation_url, tonality, meter, vibe, submitted_by, updated_at)
  values (
    v_id, v_title, v_display_artist,
    nullif(trim(payload->>'first_line'), ''), nullif(trim(payload->>'hook'), ''),
    (payload->>'year_written')::int, coalesce(nullif(payload->>'year_written_precision', ''), 'exact'),
    v_notes, case when v_notes is null then null else nullif(payload->>'notes_source', '') end,
    v_chart, nullif(trim(payload->>'genius_url'), ''), nullif(trim(payload->>'score_url'), ''),
    nullif(trim(payload->>'translation_url'), ''), nullif(payload->>'tonality', ''),
    nullif(payload->>'meter', ''), nullif(payload->>'vibe', ''), v_submitter, now());

  for v_item in select * from jsonb_array_elements(coalesce(payload->'recordings', '[]'::jsonb)) loop
    for v_key in select jsonb_object_keys(v_item) loop
      if not v_key = any (recording_keys) then raise exception 'Unknown recording key "%".', v_key; end if;
    end loop;
    v_name := nullif(trim(v_item->>'artist'), '');
    if v_name is null then raise exception 'Each recording needs an artist.'; end if;
    select id into v_ref from public.artists where lower(name) = lower(v_name) order by name limit 1;
    if v_ref is null then insert into public.artists (name) values (v_name) returning id into v_ref; end if;
    insert into public.song_recording_artists (song_id, artist_id, position, year, youtube_url, spotify_url)
    values (v_id, v_ref, v_pos, (v_item->>'year')::int,
            nullif(trim(v_item->>'youtube_url'), ''), nullif(trim(v_item->>'spotify_url'), ''));
    v_pos := v_pos + 1;
  end loop;

  for v_name in select trim(x) from jsonb_array_elements_text(coalesce(payload->'composers', '[]'::jsonb)) x where trim(x) <> '' loop
    select id into v_ref from public.people where lower(name) = lower(v_name) order by name limit 1;
    if v_ref is null then insert into public.people (name) values (v_name) returning id into v_ref; end if;
    insert into public.song_composers (song_id, person_id) values (v_id, v_ref) on conflict do nothing;
  end loop;
  for v_name in select trim(x) from jsonb_array_elements_text(coalesce(payload->'lyricists', '[]'::jsonb)) x where trim(x) <> '' loop
    select id into v_ref from public.people where lower(name) = lower(v_name) order by name limit 1;
    if v_ref is null then insert into public.people (name) values (v_name) returning id into v_ref; end if;
    insert into public.song_lyricists (song_id, person_id) values (v_id, v_ref) on conflict do nothing;
  end loop;

  for v_item in select * from jsonb_array_elements(coalesce(payload->'tags', '[]'::jsonb)) loop
    for v_key in select jsonb_object_keys(v_item) loop
      if not v_key = any (tag_keys) then raise exception 'Unknown tag key "%".', v_key; end if;
    end loop;
    select id into v_ref from public.tags where type = v_item->>'type' and name = v_item->>'name';
    if v_ref is null then raise exception 'There is no % tag named "%".', v_item->>'type', v_item->>'name'; end if;
    insert into public.song_tags (song_id, tag_id, context)
    values (v_id, v_ref, coalesce(v_item->>'context', 'general')) on conflict do nothing;
  end loop;

  insert into public.song_alternate_titles (song_id, title)
  select distinct v_id, trim(x) from jsonb_array_elements_text(coalesce(payload->'alternate_titles', '[]'::jsonb)) x
  where trim(x) <> '' and lower(trim(x)) <> lower(v_title)
  on conflict do nothing;

  -- Set by an admin, the chart counts as approved, as in the song editor.
  if v_chart is not null then
    insert into public.chord_chart_submissions (song_id, url, submitted_by, status, reviewed_by, reviewed_at)
    values (v_id, v_chart, v_submitter, 'approved', v_submitter, now());
  end if;

  if not exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
                 where st.song_id = v_id and t.type = 'genre') then
    raise exception 'Every song needs a genre.';
  end if;
  if not exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
                 where st.song_id = v_id and t.type = 'language') then
    raise exception 'Every song needs a language tag.';
  end if;
  if exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
             where st.song_id = v_id group by t.type having count(distinct t.id) > 3) then
    raise exception 'At most 3 tags of one type.';
  end if;
  if exists (
    with recursive ancestor(tag_id) as (
      select r.related_tag_id from public.song_tags st
      join public.tag_relations r on r.tag_id = st.tag_id and r.kind = 'parent'
      where st.song_id = v_id
      union
      select r.related_tag_id from ancestor a
      join public.tag_relations r on r.tag_id = a.tag_id and r.kind = 'parent'
    )
    select 1 from ancestor a join public.song_tags st on st.tag_id = a.tag_id and st.song_id = v_id
  ) then
    raise exception 'A tag is set together with its parent: keep only the more specific one.';
  end if;

  return v_id;
end;
$$;

create or replace function public.add_recording(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  keys constant text[] := public.assistant_payload_keys('add_recording');
  v_key text;
  v_song uuid;
  v_name text;
  v_artist uuid;
  v_pos int;
begin
  if public.is_connector_token() then
    raise exception 'Connected apps can''t add recordings.' using errcode = '42501';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'The payload must be a JSON object.';
  end if;
  for v_key in select jsonb_object_keys(payload) loop
    if not v_key = any (keys) then raise exception 'Unknown key "%".', v_key; end if;
  end loop;

  v_song := nullif(trim(payload->>'song_id'), '')::uuid;
  if v_song is null or not exists (select 1 from public.songs where id = v_song) then
    raise exception 'No song with id %.', coalesce(v_song::text, '(none)');
  end if;
  if not exists (select 1 from public.profiles where username = payload->>'submitter' and role = 'admin') then
    raise exception 'submitter must be the username of an admin.';
  end if;
  v_name := nullif(trim(payload->>'artist'), '');
  if v_name is null then raise exception 'artist is required.'; end if;

  select id into v_artist from public.artists where lower(name) = lower(v_name) order by name limit 1;
  if v_artist is not null then
    select position into v_pos from public.song_recording_artists where song_id = v_song and artist_id = v_artist;
    if found then return jsonb_build_object('position', v_pos, 'added', false); end if;
  end if;

  if (select count(*) from public.song_recording_artists where song_id = v_song) >= 4 then
    raise exception 'This song already has 4 recordings.';
  end if;
  if v_artist is null then insert into public.artists (name) values (v_name) returning id into v_artist; end if;

  select coalesce(max(position) + 1, 0) into v_pos from public.song_recording_artists where song_id = v_song;
  insert into public.song_recording_artists (song_id, artist_id, position, year, youtube_url, spotify_url)
  values (v_song, v_artist, v_pos, (payload->>'year')::int,
          nullif(trim(payload->>'youtube_url'), ''), nullif(trim(payload->>'spotify_url'), ''));
  -- A song added with no recording takes its artist line from its first one.
  update public.songs set display_artist = (select name from public.artists where id = v_artist), updated_at = now()
  where id = v_song and display_artist is null and v_pos = 0;
  return jsonb_build_object('position', v_pos, 'added', true);
end;
$$;

create or replace function public.update_song(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  field_keys constant text[] := public.assistant_payload_keys('update_song.fields');
  list_keys constant text[] := public.assistant_payload_keys('update_song.lists');
  tag_keys constant text[] := public.assistant_payload_keys('tag');
  v_song uuid;
  v_submitter uuid;
  v_old public.songs;
  v_new public.songs;
  v_patch jsonb := '{}'::jsonb;
  v_changes jsonb := '{}'::jsonb;
  v_key text;
  v_val jsonb;
  v_item jsonb;
  v_name text;
  v_ref uuid;
  v_ctx text;
  v_n int;
  v_added jsonb;
  v_removed jsonb;
  v_tags_changed boolean := false;
begin
  if public.is_connector_token() then
    raise exception 'Connected apps can''t change songs.' using errcode = '42501';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'The payload must be a JSON object.';
  end if;
  for v_key in select jsonb_object_keys(payload) loop
    if not (v_key = any (field_keys) or v_key = any (list_keys) or v_key in ('song_id', 'submitter')) then
      raise exception 'Unknown key "%".', v_key;
    end if;
  end loop;

  v_song := nullif(trim(payload->>'song_id'), '')::uuid;
  select * into v_old from public.songs where id = v_song for update;
  if not found then raise exception 'No song with id %.', coalesce(v_song::text, '(none)'); end if;
  select id into v_submitter from public.profiles where username = payload->>'submitter' and role = 'admin';
  if v_submitter is null then raise exception 'submitter must be the username of an admin.'; end if;

  -- Fields: present sets (null or "" clears), absent leaves alone.
  for v_key in select k from jsonb_object_keys(payload) k where k = any (field_keys) loop
    v_val := payload->v_key;
    if jsonb_typeof(v_val) = 'string' then
      v_val := coalesce(to_jsonb(nullif(trim(v_val #>> '{}'), '')), 'null'::jsonb);
    end if;
    if v_key = 'title' and v_val = 'null'::jsonb then raise exception 'title can''t be cleared.'; end if;
    if v_key = 'year_written_precision' and v_val = 'null'::jsonb then v_val := '"exact"'; end if;
    v_patch := v_patch || jsonb_build_object(v_key, v_val);
  end loop;

  if v_patch->>'chord_chart_url' is not null
     and v_patch->>'chord_chart_url' !~* '^https?://([a-z0-9-]+\.)*ultimate-guitar\.com/.+' then
    raise exception 'chord_chart_url must be an Ultimate Guitar link.';
  end if;
  if v_patch->>'genius_url' is not null and v_patch->>'genius_url' !~* '^https?://([a-z0-9-]+\.)*genius\.com/.+' then
    raise exception 'genius_url must be a Genius link.';
  end if;
  if v_patch ? 'notes_source' and v_patch->>'notes_source' is not null
     and coalesce(v_patch->>'notes', case when v_patch ? 'notes' then null else v_old.notes end) is null then
    raise exception 'notes_source needs notes.';
  end if;

  v_new := jsonb_populate_record(v_old, to_jsonb(v_old) || v_patch);
  if v_patch ? 'notes' and v_new.notes is distinct from v_old.notes and not v_patch ? 'notes_source' then
    v_new.notes_source := null;
  end if;
  if v_new.notes is null then v_new.notes_source := null; end if;

  update public.songs set
    title = v_new.title, first_line = v_new.first_line, hook = v_new.hook,
    year_written = v_new.year_written, year_written_precision = v_new.year_written_precision,
    notes = v_new.notes, chord_chart_url = v_new.chord_chart_url,
    chord_chart_pending = case when v_new.chord_chart_url is distinct from v_old.chord_chart_url
                               or v_new.chord_chart_url is null then false else chord_chart_pending end,
    genius_url = v_new.genius_url, score_url = v_new.score_url, translation_url = v_new.translation_url,
    tonality = v_new.tonality, meter = v_new.meter, vibe = v_new.vibe
  where id = v_song;
  -- Apart, because changing notes clears notes_source unless it changes too.
  if v_new.notes_source is distinct from (select notes_source from public.songs where id = v_song) then
    update public.songs set notes_source = v_new.notes_source where id = v_song;
  end if;

  for v_key in select unnest(field_keys) loop
    if (to_jsonb(v_old)->v_key) is distinct from (to_jsonb(v_new)->v_key) then
      v_changes := v_changes || jsonb_build_object(v_key,
        jsonb_build_object('old', to_jsonb(v_old)->v_key, 'new', to_jsonb(v_new)->v_key));
    end if;
  end loop;

  -- A chart an admin sets counts as approved, as in the song editor.
  if v_new.chord_chart_url is not null and v_new.chord_chart_url is distinct from v_old.chord_chart_url then
    update public.chord_chart_submissions set status = 'approved', reviewed_by = v_submitter, reviewed_at = now()
    where id = (select id from public.chord_chart_submissions
                where song_id = v_song and url = v_new.chord_chart_url and status = 'pending' limit 1);
    if not found then
      insert into public.chord_chart_submissions (song_id, url, submitted_by, status, reviewed_by, reviewed_at)
      values (v_song, v_new.chord_chart_url, v_submitter, 'approved', v_submitter, now());
    end if;
  end if;

  -- Composers and lyricists: add finds or creates the person; remove must name
  -- someone credited on the song.
  foreach v_key in array array['composers', 'lyricists'] loop
    v_added := '[]'; v_removed := '[]';
    for v_name in select trim(x) from jsonb_array_elements_text(coalesce(payload->('remove_' || v_key), '[]')) x loop
      execute format('delete from public.song_%s c using public.people p
                      where c.song_id = $1 and p.id = c.person_id and lower(p.name) = lower($2)
                      returning p.name', v_key)
      into v_ctx using v_song, v_name;
      if v_ctx is null then raise exception 'No % named "%" on this song.', rtrim(v_key, 's'), v_name; end if;
      v_removed := v_removed || to_jsonb(v_ctx);
    end loop;
    for v_name in select trim(x) from jsonb_array_elements_text(coalesce(payload->('add_' || v_key), '[]')) x where trim(x) <> '' loop
      select id into v_ref from public.people where lower(name) = lower(v_name) order by name limit 1;
      if v_ref is null then insert into public.people (name) values (v_name) returning id into v_ref; end if;
      execute format('insert into public.song_%s (song_id, person_id) values ($1, $2) on conflict do nothing', v_key)
      using v_song, v_ref;
      get diagnostics v_n = row_count;
      if v_n > 0 then v_added := v_added || to_jsonb((select name from public.people where id = v_ref)); end if;
    end loop;
    if v_added <> '[]' or v_removed <> '[]' then
      v_changes := v_changes || jsonb_build_object(v_key, jsonb_build_object('added', v_added, 'removed', v_removed));
    end if;
  end loop;

  v_added := '[]'; v_removed := '[]';
  for v_name in select trim(x) from jsonb_array_elements_text(coalesce(payload->'remove_alternate_titles', '[]')) x loop
    delete from public.song_alternate_titles where song_id = v_song and lower(title) = lower(v_name)
    returning title into v_ctx;
    if v_ctx is null then raise exception 'No alternate title "%" on this song.', v_name; end if;
    v_removed := v_removed || to_jsonb(v_ctx);
  end loop;
  for v_name in select trim(x) from jsonb_array_elements_text(coalesce(payload->'add_alternate_titles', '[]')) x where trim(x) <> '' loop
    if lower(v_name) = lower(v_new.title)
       or exists (select 1 from public.song_alternate_titles where song_id = v_song and lower(title) = lower(v_name)) then
      continue;
    end if;
    insert into public.song_alternate_titles (song_id, title) values (v_song, v_name);
    v_added := v_added || to_jsonb(v_name);
  end loop;
  if v_added <> '[]' or v_removed <> '[]' then
    v_changes := v_changes || jsonb_build_object('alternate_titles', jsonb_build_object('added', v_added, 'removed', v_removed));
  end if;

  -- Tags: looked up, never created. Remove without a context takes the tag off
  -- in every context it has on the song.
  v_added := '[]'; v_removed := '[]';
  for v_item in select * from jsonb_array_elements(coalesce(payload->'remove_tags', '[]')) loop
    for v_key in select jsonb_object_keys(v_item) loop
      if not v_key = any (tag_keys) then raise exception 'Unknown tag key "%".', v_key; end if;
    end loop;
    select id into v_ref from public.tags where type = v_item->>'type' and name = v_item->>'name';
    if v_ref is null then raise exception 'There is no % tag named "%".', v_item->>'type', v_item->>'name'; end if;
    delete from public.song_tags where song_id = v_song and tag_id = v_ref
      and (v_item->>'context' is null or context = v_item->>'context');
    get diagnostics v_n = row_count;
    if v_n = 0 then raise exception 'The % tag "%" isn''t on this song.', v_item->>'type', v_item->>'name'; end if;
    v_removed := v_removed || v_item;
  end loop;
  for v_item in select * from jsonb_array_elements(coalesce(payload->'add_tags', '[]')) loop
    for v_key in select jsonb_object_keys(v_item) loop
      if not v_key = any (tag_keys) then raise exception 'Unknown tag key "%".', v_key; end if;
    end loop;
    select id into v_ref from public.tags where type = v_item->>'type' and name = v_item->>'name';
    if v_ref is null then raise exception 'There is no % tag named "%".', v_item->>'type', v_item->>'name'; end if;
    v_ctx := coalesce(v_item->>'context', 'general');
    insert into public.song_tags (song_id, tag_id, context) values (v_song, v_ref, v_ctx) on conflict do nothing;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_added := v_added || (v_item || jsonb_build_object('context', v_ctx)); end if;
  end loop;
  if v_added <> '[]' or v_removed <> '[]' then
    v_tags_changed := true;
    v_changes := v_changes || jsonb_build_object('tags', jsonb_build_object('added', v_added, 'removed', v_removed));
  end if;

  if v_tags_changed then
    if not exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
                   where st.song_id = v_song and t.type = 'genre') then
      raise exception 'Every song needs a genre.';
    end if;
    if not exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
                   where st.song_id = v_song and t.type = 'language') then
      raise exception 'Every song needs a language tag.';
    end if;
    if exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
               where st.song_id = v_song group by t.type having count(distinct t.id) > 3) then
      raise exception 'At most 3 tags of one type.';
    end if;
    if exists (
      with recursive ancestor(tag_id) as (
        select r.related_tag_id from public.song_tags st
        join public.tag_relations r on r.tag_id = st.tag_id and r.kind = 'parent'
        where st.song_id = v_song
        union
        select r.related_tag_id from ancestor a
        join public.tag_relations r on r.tag_id = a.tag_id and r.kind = 'parent'
      )
      select 1 from ancestor a join public.song_tags st on st.tag_id = a.tag_id and st.song_id = v_song
    ) then
      raise exception 'A tag is set together with its parent: keep only the more specific one.';
    end if;
  end if;

  if v_changes <> '{}'::jsonb then
    update public.songs set updated_at = now() where id = v_song;
  end if;
  return jsonb_build_object('song_id', v_song, 'changes', v_changes);
end;
$$;

create or replace function public.update_recording(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  keys constant text[] := public.assistant_payload_keys('update_recording');
  v_key text;
  v_song uuid;
  v_name text;
  v_artist uuid;
  v_old public.song_recording_artists;
  v_new public.song_recording_artists;
  v_patch jsonb := '{}'::jsonb;
  v_changes jsonb := '{}'::jsonb;
  v_val text;
  v_old_artist text;
begin
  if public.is_connector_token() then
    raise exception 'Connected apps can''t change recordings.' using errcode = '42501';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'The payload must be a JSON object.';
  end if;
  for v_key in select jsonb_object_keys(payload) loop
    if not v_key = any (keys) then raise exception 'Unknown key "%".', v_key; end if;
  end loop;

  v_song := nullif(trim(payload->>'song_id'), '')::uuid;
  select display_artist into v_old_artist from public.songs where id = v_song for update;
  if not found then raise exception 'No song with id %.', coalesce(v_song::text, '(none)'); end if;
  if not exists (select 1 from public.profiles where username = payload->>'submitter' and role = 'admin') then
    raise exception 'submitter must be the username of an admin.';
  end if;
  v_name := nullif(trim(payload->>'artist'), '');
  if v_name is null then raise exception 'artist is required.'; end if;
  select r.* into v_old from public.song_recording_artists r join public.artists a on a.id = r.artist_id
  where r.song_id = v_song and lower(a.name) = lower(v_name);
  if not found then
    raise exception 'This song has no recording by "%". Add one with add_recording.', v_name;
  end if;
  select name into v_name from public.artists where id = v_old.artist_id;

  if payload ? 'year' then
    v_patch := v_patch || jsonb_build_object('year', nullif(payload->>'year', '')::int);
  end if;
  foreach v_key in array array['youtube', 'spotify'] loop
    if payload ? (v_key || '_url') then
      v_val := nullif(trim(payload->>(v_key || '_url')), '');
      v_patch := v_patch || jsonb_build_object(v_key || '_url', public.canonical_recording_url(v_key, v_val));
    end if;
  end loop;
  if payload ? 'make_primary' and payload->'make_primary' <> 'true'::jsonb then
    raise exception 'make_primary only takes true.';
  end if;

  v_new := jsonb_populate_record(v_old, to_jsonb(v_old) || v_patch);
  update public.song_recording_artists
  set year = v_new.year, youtube_url = v_new.youtube_url, spotify_url = v_new.spotify_url
  where song_id = v_song and artist_id = v_old.artist_id;
  foreach v_key in array array['year', 'youtube_url', 'spotify_url'] loop
    if (to_jsonb(v_old)->v_key) is distinct from (to_jsonb(v_new)->v_key) then
      v_changes := v_changes || jsonb_build_object(v_key,
        jsonb_build_object('old', to_jsonb(v_old)->v_key, 'new', to_jsonb(v_new)->v_key));
    end if;
  end loop;

  if payload ? 'make_primary' and (v_old.position is distinct from 0 or v_old_artist is distinct from v_name) then
    update public.song_recording_artists set position = position + 1
    where song_id = v_song and artist_id <> v_old.artist_id and position < coalesce(v_old.position, 2147483647);
    update public.song_recording_artists set position = 0 where song_id = v_song and artist_id = v_old.artist_id;
    update public.songs set display_artist = v_name where id = v_song;
    v_changes := v_changes
      || jsonb_build_object('position', jsonb_build_object('old', v_old.position, 'new', 0))
      || case when v_old_artist is distinct from v_name
              then jsonb_build_object('display_artist', jsonb_build_object('old', v_old_artist, 'new', v_name))
              else '{}'::jsonb end;
  end if;

  if v_changes <> '{}'::jsonb then
    update public.songs set updated_at = now() where id = v_song;
  end if;
  return jsonb_build_object('song_id', v_song, 'artist', v_name, 'changes', v_changes);
end;
$$;

-- The values a check constraint allows, in its order.
create or replace function public.assistant_allowed_values(p_table regclass, p_column text)
returns text
language sql
stable
set search_path = ''
as $$
  select string_agg('`' || v[1] || '`', ', ')
  from (
    select pg_get_constraintdef(c.oid) as def from pg_catalog.pg_constraint c
    where c.conrelid = p_table and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ~ ('\m' || p_column || '\M = ANY')
    limit 1
  ) d, regexp_matches(d.def, '''([^'']*)''::text', 'g') v;
$$;
revoke all on function public.assistant_allowed_values(regclass, text) from public, anon, authenticated;

-- The whole guide as assistants read it: the title, the version line, the
-- rules, the reference and the changes. p_draft_note previews an unsaved body
-- as the next version.
create or replace function public.render_assistant_guide(p_slug text, p_body text, p_draft_note text default null)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_version int;
  v_saved timestamptz;
  v_migration text;
  v_title text;
  v_rest text;
  v_tags text;
  v_changes text;
  v_keys text;
begin
  select version, updated_at into v_version, v_saved from public.assistant_guides where slug = p_slug;
  if not found then return null; end if;
  if p_draft_note is not null then
    v_version := v_version + 1;
    v_saved := now();
  end if;
  select max(version) into v_migration from supabase_migrations.schema_migrations;

  if p_body like '# %' then
    v_title := split_part(p_body, E'\n', 1);
    v_rest := ltrim(substr(p_body, length(v_title) + 1), E'\n');
  else
    v_title := null;
    v_rest := p_body;
  end if;

  select string_agg(format('- **%s:** %s', type, names), E'\n' order by type) into v_tags
  from (
    select t.type, string_agg(t.name || coalesce(' (' || p.parents || ')', ''), ', ' order by t.name) as names
    from public.tags t
    left join lateral (
      select string_agg(pt.name, ', ' order by pt.name) as parents
      from public.tag_relations r join public.tags pt on pt.id = r.related_tag_id
      where r.tag_id = t.id and r.kind = 'parent'
    ) p on true
    group by t.type
  ) x;

  v_keys := concat_ws(E'\n',
    '- `add_song`: ' || array_to_string(public.assistant_payload_keys('add_song'), ', '),
    '  - each of `recordings`: ' || array_to_string(public.assistant_payload_keys('recording'), ', '),
    '  - each of `tags`: ' || array_to_string(public.assistant_payload_keys('tag'), ', '),
    '- `add_recording`: ' || array_to_string(public.assistant_payload_keys('add_recording'), ', '),
    '- `update_song`: song_id, submitter, ' || array_to_string(public.assistant_payload_keys('update_song.fields'), ', ')
      || ', ' || array_to_string(public.assistant_payload_keys('update_song.lists'), ', '),
    '  - each of `add_tags` and `remove_tags`: ' || array_to_string(public.assistant_payload_keys('tag'), ', '),
    '- `update_recording`: ' || array_to_string(public.assistant_payload_keys('update_recording'), ', '));

  select string_agg(
    format('- **Version %s, %s:**', version, to_char(saved_at at time zone 'America/New_York', 'YYYY-MM-DD'))
      || case when note like E'%\n%'
              then E'\n' || (select string_agg('  - ' || l, E'\n') from regexp_split_to_table(trim(note), E'\n+') l)
              else ' ' || note end,
    E'\n' order by version desc) into v_changes
  from (
    select version, saved_at, note from public.assistant_guide_versions where slug = p_slug
    union all
    select v_version, v_saved, p_draft_note where p_draft_note is not null
  ) v;

  return concat_ws(E'\n\n',
    v_title,
    format('**Version %s · %s · database at migration %s**', v_version,
           to_char(v_saved at time zone 'America/New_York', 'YYYY-MM-DD'), v_migration),
    rtrim(v_rest, E'\n'),
    '## Reference',
    'Generated from the database each time this guide is read, so it''s always current.',
    '### Tags',
    'Use the names exactly. A tag shown with a parent in brackets sits under that parent: never set both.',
    v_tags,
    '### Allowed values',
    concat_ws(E'\n',
      '- `vibe`: ' || public.assistant_allowed_values('public.songs', 'vibe'),
      '- `notes_source`: ' || public.assistant_allowed_values('public.songs', 'notes_source'),
      '- `year_written_precision`: ' || public.assistant_allowed_values('public.songs', 'year_written_precision'),
      '- tag `context`: ' || public.assistant_allowed_values('public.song_tags', 'context')),
    '### Keys each function accepts',
    v_keys,
    '## Changes',
    v_changes) || E'\n';
end;
$$;
revoke all on function public.render_assistant_guide(text, text, text) from public, anon, authenticated;
grant execute on function public.render_assistant_guide(text, text, text) to service_role;

create or replace function public.assistant_guide(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select public.render_assistant_guide(slug, body) from public.assistant_guides where slug = p_slug;
$$;
grant execute on function public.assistant_guide(text) to anon, authenticated, service_role;
