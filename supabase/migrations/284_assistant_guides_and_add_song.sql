-- Migration 284: assistant guides in the database, and add_song and
-- add_recording for assistants.
--
-- Ben adds songs through his own Supabase connection in ChatGPT and Claude.
-- Those assistants can't read singjam.org word for word (web fetch returns a
-- summary), and a hand-pasted DO block can't return the id it created. So:
--
-- 1. public.assistant_guides holds the guides they follow, and
--    public.assistant_guide(slug) returns one word for word. The page
--    /assistants/adding-songs.md shows the same row. A guide is edited by a
--    migration that replaces its body.
--
-- 2. public.add_song(payload jsonb) adds one song and its related rows in one
--    call and returns its id. It does what the guide's DO block did (submitter
--    check, duplicate check, artists and people found or created, tags looked up
--    and never created, genre and language required, at most 3 tags a type, no
--    tag beside its ancestor, at most 4 recordings), plus alternate titles and an
--    approved chord chart. The caller supplies the id, so a retry of a call that
--    already saved returns the same id.
--
-- 3. public.add_recording(payload jsonb) adds a cover's recording to a song
--    that's already there, after its other recordings.
--
-- Only the database's admin roles may run 2 and 3: the assistants connect as
-- postgres; members and connected apps can't.

create table if not exists public.assistant_guides (
  slug       text primary key,
  body       text not null,
  updated_at timestamptz not null default now()
);

alter table public.assistant_guides enable row level security;
drop policy if exists "Anyone can read assistant guides" on public.assistant_guides;
create policy "Anyone can read assistant guides" on public.assistant_guides for select using (true);

grant select on public.assistant_guides to anon;
grant select, insert, update, delete on public.assistant_guides to authenticated;
grant select, insert, update, delete on public.assistant_guides to service_role;
select public.block_connector_writes('public.assistant_guides');

create or replace function public.assistant_guide(p_slug text)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select body from public.assistant_guides where slug = p_slug;
$$;

grant execute on function public.assistant_guide(text) to anon, authenticated, service_role;

create or replace function public.add_song(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  song_keys constant text[] := array[
    'id', 'submitter', 'title', 'first_line', 'hook', 'year_written', 'year_written_precision',
    'notes', 'notes_source', 'composers', 'lyricists', 'recordings', 'tags', 'alternate_titles',
    'chord_chart_url', 'genius_url', 'score_url', 'translation_url', 'tonality', 'meter', 'vibe',
    'different_song'];
  recording_keys constant text[] := array['artist', 'year', 'youtube_url', 'spotify_url'];
  tag_keys constant text[] := array['type', 'name', 'context'];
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

revoke all on function public.add_song(jsonb) from public, anon, authenticated;
grant execute on function public.add_song(jsonb) to service_role;

-- add_recording(payload jsonb): one more recording on an existing song (a
-- cover), after the ones it has, never replacing the best-known one. An artist
-- already on the song is reported, not added again, so a retry is safe.
-- Returns {"position": n, "added": true|false}.
create or replace function public.add_recording(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  keys constant text[] := array['song_id', 'submitter', 'artist', 'year', 'youtube_url', 'spotify_url'];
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

revoke all on function public.add_recording(jsonb) from public, anon, authenticated;
grant execute on function public.add_recording(jsonb) to service_role;

insert into public.assistant_guides (slug, body)
values ('adding-songs', $guide$# Adding a song to SingJam through Supabase

**Version 3 · 2026-12-11 · production schema at migration 284**

**Read this guide word for word over Supabase:** `select public.assistant_guide('adding-songs');` A web page or fetch tool may give you a summary instead. The web copy at https://singjam.org/assistants/adding-songs.md comes from the same database row.

This guide is for an AI assistant (ChatGPT, Claude or another) that Ben has given SQL access to the SingJam Supabase project, when he asks it to add a song. Follow it exactly. When it and your own judgement disagree, follow the guide and tell Ben. Ben supervises the first song you add this way.

You add a song with one function call, `public.add_song(payload)`. It does the database work and the checks. Your job is the research: is the song already there, and what can you verify about it?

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

### Tags

- Use only names that exist in `tags` for that type: `select type, name from public.tags where type = 'genre' order by name;` An unknown name is refused; tags are never created.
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
       s.id, s.title, s.first_line, s.hook, s.year_written, s.chord_chart_url, p.username as added_by,
       (select string_agg(x.name, ', ') from public.song_composers c join public.people x on x.id = c.person_id where c.song_id = s.id) as composers,
       (select string_agg(x.name, ', ') from public.song_lyricists c join public.people x on x.id = c.person_id where c.song_id = s.id) as lyricists,
       (select string_agg(a.name || coalesce(' (' || r.year || ')', ''), '; ' order by r.position)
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

## 8. What you may and may not change

**Allowed:**
- Calling `add_song`, which adds one song with its recordings, credits, tags, alternate titles and chart.
- Calling `add_recording`, which adds one recording to an existing song.
- Both functions also create `artists` and `people` rows when a name isn't there yet.
- Reading any song table.

**Never:**
- Delete anything.
- Change an existing song, its recordings or its tags, beyond adding a recording with `add_recording`.
- Write SQL that inserts or updates rows yourself instead of calling `add_song` or `add_recording`.
- Create tags, hymn texts or tunes.
- Read or change jams, profiles (beyond what `add_song` does), tickets or anything else outside songs.
- Put lyrics in notes, or credit a writer from a single streaming service.

## 9. What was checked

- The Supabase connection runs as `postgres`, the admin role. It bypasses row-level security and the read-only block on SingJam's own connector, so section 8 is the guard.
- The Supabase SQL tool shows rows only: no `raise notice` messages. With several statements in one call, it returns only the last one's rows. A value from `select gen_random_uuid()` can be reused in a later call.
- `add_song`, `add_recording` and `assistant_guide` are covered by automated tests on a local database with fake data: a full add and read-back, each refusal listed in section 5, retries, two songs with one title, and recordings added to an existing song.
- ChatGPT's Supabase connection wasn't tested directly. These checks were made through Supabase's own SQL tool as Claude uses it.

## Changes

- **Version 3, 2026-12-11:**
  - The guide now lives in the database (`assistant_guide`).
  - Songs are added with `add_song` instead of a pasted block, and retries reuse the same id.
  - Covers are added to the existing song with `add_recording`.
  - New song identity rules (covers, variants, when to ask).
  - Two-source rule for the first line and hook.
  - Chord charts.
  - Every column explained.
  - `search_songs` and alternate titles described accurately.
  - What may be created is spelled out.
- **Version 2, 2026-12-11:**
  - Look for a first line and hook on every song.
  - A language tag is required.
  - The song's id is generated first and the read-back looks it up by id.
- **Version 1, 2026-12-11:** first version.
$guide$)
on conflict (slug) do update set body = excluded.body, updated_at = now();
