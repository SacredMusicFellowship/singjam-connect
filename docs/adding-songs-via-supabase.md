# Adding a song to SingJam through Supabase

**Version 2 · 2026-12-11 · checked against the production schema at migration 283**

Served as-is at https://singjam.org/assistants/adding-songs.md (not linked from the site; changes here go live with the next deploy).

This guide is for an AI assistant (ChatGPT, Claude or another) that Ben has given SQL access to the SingJam Supabase project, when he asks it to add a song. Follow it exactly. When it and your own judgement disagree, follow the guide and tell Ben.

The add form on singjam.org is still the better path for one song: it checks for duplicates and runs the automatic fill. Use this guide when Ben asks for a direct insert.

## 1. What a direct insert skips

Adding a song on singjam.org runs this chain:

| Step | Where it runs | What it does | After a direct insert |
|---|---|---|---|
| Duplicate check | `/api/songs/submit` → `findExistingSong` | Searches titles, alternate titles and the artist's songs; refuses a match | **You do it** (step 2) |
| Spotify match | add form | Picks the recording and its release year | **You do it** |
| Recording and video | `/api/songs/submit` | Saves the artist, Spotify link and the YouTube video shown in the preview | **You do it** |
| `submitted_by`, `add_hints` | `/api/songs/submit` | Records who added it and their hints (kind, community…) | **You set `submitted_by`**; leave `add_hints` empty |
| Slug | database trigger `songs_slug_guard`, refreshed when credits or `music` tags change | Builds the URL from title, writers and music culture | Automatic |
| Automatic fill | `enrich-song-background` → `enrichSong` | Two models plus MusicBrainz, LRCLIB, Hymnary, Wikipedia, Wikidata, Genius, Sefaria. Fills **only empty fields**, and only facts two sources agree on: writers, year written, recording year, key, meter, vibe, first line, hook, notes, tags, alternate titles, productions, scripture sources, Genius link, extra landmark recordings, hymn text and tune | **Never runs.** Nothing can start it from SQL (it needs a server secret) |
| First-line search | starts when the song is added to a set | Web search for the first line, if it's still empty | Runs if the song later goes into a set |
| YouTube backfill | hourly scheduled function | Checks saved video links, and searches for an official video for a recording with none | Automatic |
| “Suggest improvements” | song editor, `/api/songs/[id]/enrich` | The same sources as the fill, run as a review. **Saves nothing**: an editor ticks what to apply | Ben runs it afterwards (step 7) |

So after a direct insert, everything the song shows is what you wrote. Check each fact before you save it.

## 2. Is it a new song?

Search first, with the title and any other names it goes by:

```sql
select song_id, title, slug, aka, first_line, composers, recording_artists
from public.search_songs('Everlong', 25);
```

- **A cover is the same song.** If the song is already there under another artist, don't add it again. Add the new recording to the existing song instead (step 4), as long as it has fewer than 4 recordings.
- **Same title, different song.** A pop “Hallelujah” and the hymn are separate songs. Different words set to the same traditional tune can also be separate songs.
- **Use the first line and the writers** to settle an unclear title match. Same first line and writers: same song. Different first line, or different writers: different song.
- **Still unsure? Stop and ask Ben.** Don't add a second copy, and don't change the existing one.

## 3. Fields: required, optional, never set

The database itself requires only `title`. This guide requires more.

**Required**

| Field | Value |
|---|---|
| `songs.title` | The title as the song is usually printed |
| `songs.submitted_by` | Ben's profile id: look it up each time (see the example), never copy one from memory |
| at least one **genre** tag | From the `tags` table |
| a **language** tag | The language it's sung in |
| a recording | The best-known recording, unless it's a traditional song with no recording to point to |

**Optional: leave blank when unsure**

`year_written`, `first_line`, `hook`, `notes` (with `notes_source`), `tonality`, `meter`, `vibe`, writers, recording `year`, `youtube_url`, `spotify_url`, every other tag type. A blank stays blank: the fill won't run on this song, and “Suggest improvements” proposes values for Ben to tick.

**Always look for:** `first_line` and `hook`. The database doesn't require them, but they're what people recognize a song by, so looking for both is part of adding every song. Save each one that you verify, and leave the other blank (rules in section 4).

**Never set**

`slug`, `title_normalized`, `created_at`, `updated_at`, `former_slug`, `needs_review`, `enrichment_started_at`, `enrichment_finished_at`, `enrichment_proposal`, `first_line_searched_at`, `add_hints`, `youtube_ok`, `youtube_checked_at`. Set `id` only to the UUID you generate in step 5. Leave `text_id` and `tune_id` empty too: linking a hymn's text and tune is the fill's job, so tell Ben when a hymn needs one.

## 4. Rules for each part

### Credits (`song_composers`, `song_lyricists`)

- Credit a writer only when two sources agree, or one respected songbook or reference names them (Rise Up Singing, Open Siddur, Hymnary). Streaming metadata alone (Spotify, Deezer, Shazam, AllMusic) isn't enough. Otherwise leave credits empty.
- Reuse the existing `people` row. Names are unique: match them without regard to case before creating one.
- **Words and tune are separate questions.** A traditional tune with known words: composer `Traditional`, lyricist the named writer. Known music for traditional words: the reverse. Both traditional: `Traditional` for both. Unknown is not traditional: leave it empty.
- Translated or paraphrased words: credit the original author and the translator as lyricists (Silent Night: Joseph Mohr and John Freeman Young).
- An arranger of a traditional tune is not its composer (Kingsfold arr. Vaughan Williams: composer `Traditional`).
- A song built on an older melody or poem credits only its own writers. Mention the older source in the notes.

### Recordings (`song_recording_artists`)

- At most 4 per song: the database refuses a fifth. `position` starts at 0, and the first one is the recording people know best.
- Set `songs.display_artist` to the position-0 artist's name, as the add form does.
- Reuse the existing `artists` row. Names are unique: match them without regard to case.
- `year` is the original release year of that recording, from a source you can name. A compilation's or reissue's date doesn't count, and neither does a date that could belong to a re-recording. If in doubt, leave it empty.
- `youtube_url`: the artist's official upload (`https://www.youtube.com/watch?v=…`), or empty, in which case the hourly backfill searches. `spotify_url`: the track link (`https://open.spotify.com/track/…`), or empty.

### Tags (`song_tags`)

- Use only names that exist in `tags` for that type. Never create a tag. Look them up: `select type, name from public.tags where type = 'genre' order by name;`
- **Most specific only.** Never a tag together with its parent or any ancestor (Romance, not Love and Romance; Sephardi, not Jewish and Sephardi; Contemporary Jewish, not Sacred and Contemporary Jewish). Parents are in `tag_relations` (`tag_id` = child, `related_tag_id` = parent, `kind = 'parent'`).
- Never use a heading: genres `Gospel`, `Stage & Screen`; occasions `Christian year`, `Gatherings`, `Jewish holidays`, `Life events`, `Seasons and holidays`; communities `Anabaptist`, `Jewish movements`.
- At most 3 tags per type. Tag the song as people know it, usually from its best-known recording.
- `context` is `general`, unless words and tune come from different places: then each culture gets `lyrics` or `music` (Joy to the World: English `lyrics`, American `music`). The `music` culture becomes part of the song's URL.
- Culture is where the song comes from. A community is the faith group that sings it as its own: a hymn sung across churches is `Christian`, and one sung across Jewish communities is `Jewish`.
- A carol that hymnals print gets both the Carol and Hymn forms.
- Stage & Screen genres only for a song written for that show or film.

### First line and hook (`first_line`, `hook`)

- Look for both on every song, and check each against the version you're adding: the recording at position 0, or for a hymn its usual text. Another version's words don't count.
- `first_line`: the first sung line, as that version sings it.
- `hook`: the line people remember and sing along to, usually from the chorus. Use the title as the hook only when you've confirmed it's sung as the hook.
- Verify and save each one on its own. If you can confirm only one, save that one and leave the other blank. Don't guess, and don't fill the gap from memory.
- These two fields are the only place lyric excerpts belong. Keep each to one line.

### Notes and other fields

- Notes: two or three plain sentences in your own words, drawn from one source. No lyrics: those go only in `first_line` and `hook`. Set `notes_source = 'wikipedia'` when they come from Wikipedia, otherwise leave it empty.
- `vibe`: `Banger` or `Ballad`. `meter`: `4`, `3`, `5`, `7`, `9`, `11`, `Free` or `Irregular`. `tonality`: `Major`, `Minor`, `Dorian` and so on. Leave any of them empty when unsure.

## 5. Write the song in one statement

First get an id for the new song. This is its own call:

```sql
select gen_random_uuid() as new_song_id;
```

A `do` block can't return rows, and the Supabase SQL tool doesn't show `raise notice` messages, so the block can't report the id it created. Instead, you pass this id in as `v_song_id`. If the block fails, reuse the same id when you run it again.

Then one `do` block adds the song and every related row. It's a single statement, so it all saves or nothing does. Run it on its own in one call: the tool accepts several statements per call, but returns only the last one's rows. Fill in the values at the top. The checks at the end refuse a song with no genre or no language tag, a tag beside its parent, or more than 3 tags of a type.

The example uses Everlong, which is already in the catalogue: running it as written stops at the duplicate check.

```sql
do $$
declare
  -- Ben's account; the block stops if it isn't found.
  v_username     text    := 'bkramarz';
  -- The id from the step above.
  v_song_id      uuid    := '00000000-0000-0000-0000-000000000000';
  -- The song. Use null for anything you couldn't verify.
  v_title        text    := 'Everlong';
  v_first_line   text    := 'Hello, I''ve waited here for you';            -- null if not verified
  v_hook         text    := 'If everything could ever feel this real forever'; -- null if not verified
  v_year_written int     := 1996;
  v_notes        text    := 'Foo Fighters released "Everlong" in August 1997 as the second single from The Colour and the Shape. Dave Grohl wrote it in late 1996.';
  v_notes_source text    := 'wikipedia';            -- 'wikipedia' or null
  v_composers    text[]  := array['Dave Grohl'];    -- '{}' if unknown; 'Traditional' for a traditional tune
  v_lyricists    text[]  := array['Dave Grohl'];
  -- Best-known recording, or null artist for none.
  v_artist       text    := 'Foo Fighters';
  v_rec_year     int     := 1997;
  v_youtube      text    := 'https://www.youtube.com/watch?v=eBG7P-K-r1Y';
  v_spotify      text    := 'https://open.spotify.com/track/5UWwZ5lm5PKu6eKsHAGxOk';
  -- Tags; context defaults to general.
  v_tags         jsonb   := '[
    {"type": "genre",    "name": "Alternative Rock"},
    {"type": "language", "name": "English"},
    {"type": "culture",  "name": "American"},
    {"type": "theme",    "name": "Romance"},
    {"type": "theme",    "name": "Longing"}
  ]';
  -- Set true only after deciding in step 2 that a same-titled song is a different song.
  v_different_song boolean := false;

  v_submitter uuid;
  v_id uuid;
  v_name text;
  v_tag jsonb;
begin
  select id into v_submitter from public.profiles where username = v_username and role = 'admin';
  if v_submitter is null then raise exception 'No admin profile for %', v_username; end if;

  if not v_different_song and exists (
    select 1 from public.search_songs(v_title, 25) s
    where lower(s.title) = lower(v_title) or lower(v_title) = any (select lower(a) from unnest(s.aka) a)
  ) then
    raise exception 'A song titled "%" is already in the catalogue. Check it (step 2) before adding another.', v_title;
  end if;

  insert into public.songs (id, title, display_artist, first_line, hook, year_written, notes, notes_source, submitted_by)
  values (v_song_id, v_title, v_artist, v_first_line, v_hook, v_year_written, v_notes,
          case when v_notes is null then null else v_notes_source end, v_submitter);

  if v_artist is not null then
    select id into v_id from public.artists where lower(name) = lower(v_artist) limit 1;
    if v_id is null then insert into public.artists (name) values (v_artist) returning id into v_id; end if;
    insert into public.song_recording_artists (song_id, artist_id, position, year, youtube_url, spotify_url)
    values (v_song_id, v_id, 0, v_rec_year, v_youtube, v_spotify);
  end if;

  foreach v_name in array v_composers loop
    select id into v_id from public.people where lower(name) = lower(v_name) limit 1;
    if v_id is null then insert into public.people (name) values (v_name) returning id into v_id; end if;
    insert into public.song_composers (song_id, person_id) values (v_song_id, v_id) on conflict do nothing;
  end loop;
  foreach v_name in array v_lyricists loop
    select id into v_id from public.people where lower(name) = lower(v_name) limit 1;
    if v_id is null then insert into public.people (name) values (v_name) returning id into v_id; end if;
    insert into public.song_lyricists (song_id, person_id) values (v_song_id, v_id) on conflict do nothing;
  end loop;

  for v_tag in select * from jsonb_array_elements(v_tags) loop
    select id into v_id from public.tags where type = v_tag->>'type' and name = v_tag->>'name';
    if v_id is null then raise exception 'There is no % tag named "%"', v_tag->>'type', v_tag->>'name'; end if;
    insert into public.song_tags (song_id, tag_id, context)
    values (v_song_id, v_id, coalesce(v_tag->>'context', 'general')) on conflict do nothing;
  end loop;

  if not exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
                 where st.song_id = v_song_id and t.type = 'genre') then
    raise exception 'Every song needs a genre';
  end if;
  if not exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
                 where st.song_id = v_song_id and t.type = 'language') then
    raise exception 'Every song needs a language tag';
  end if;
  if exists (select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
             where st.song_id = v_song_id group by t.type having count(distinct t.id) > 3) then
    raise exception 'At most 3 tags of one type';
  end if;
  if exists (
    with recursive ancestor(tag_id) as (
      select r.related_tag_id from public.song_tags st
      join public.tag_relations r on r.tag_id = st.tag_id and r.kind = 'parent'
      where st.song_id = v_song_id
      union
      select r.related_tag_id from ancestor a
      join public.tag_relations r on r.tag_id = a.tag_id and r.kind = 'parent'
    )
    select 1 from ancestor a join public.song_tags st on st.tag_id = a.tag_id and st.song_id = v_song_id
  ) then
    raise exception 'A tag is set together with its parent: keep only the more specific one';
  end if;

end $$;
```

If the block raises an error, nothing was saved. Fix the value it names and run it again with the same id. If it succeeds, the tool returns an empty result.

## 6. Read it back

Run this as a separate call after the block, with the same id. Look the song up by its id, never by title: two songs can share a title. The URL is final only once the block has finished, because the slug picks up the writers at the end.

```sql
select 'https://singjam.org/songs/' || s.slug as url,
       'https://singjam.org/admin/songs/' || s.id as editor,
       s.id, s.title, s.first_line, s.hook, s.year_written, p.username as added_by,
       (select string_agg(x.name, ', ') from public.song_composers c join public.people x on x.id = c.person_id where c.song_id = s.id) as composers,
       (select string_agg(x.name, ', ') from public.song_lyricists c join public.people x on x.id = c.person_id where c.song_id = s.id) as lyricists,
       (select string_agg(a.name || coalesce(' (' || r.year || ')', ''), '; ' order by r.position)
          from public.song_recording_artists r join public.artists a on a.id = r.artist_id where r.song_id = s.id) as recordings,
       (select string_agg(t.type || ': ' || t.name || case when st.context <> 'general' then ' (' || st.context || ')' else '' end, ', ' order by t.type, t.name)
          from public.song_tags st join public.tags t on t.id = st.tag_id where st.song_id = s.id) as tags
from public.songs s left join public.profiles p on p.id = s.submitted_by
where s.id = '00000000-0000-0000-0000-000000000000';  -- the id from step 5
```

It should return exactly one row. If it returns none, the song wasn't saved. Check that `added_by` is Ben, and that the first line, hook, credits, recordings and tags are exactly what you meant to save. Then give Ben both links.

## 7. Hand it to Ben

Tell Ben:

- the song's link, and the editor link;
- what you left blank and why (including a first line or hook you couldn't verify), and where each saved fact came from;
- that “Suggest improvements” in the editor will fill gaps the automatic fill would have covered (about 5¢);
- for a hymn, that its text and tune aren't linked.

## 8. Never

- Delete anything, or change any song but the one you're adding (the only exception: adding a recording to an existing song for a cover, step 2).
- Create tags, hymn texts or tunes.
- Read or change jams, profiles (except looking up Ben's id), tickets or anything else outside songs.
- Use real lyrics in notes, or credit a writer from a single streaming service.

## Not verified when this was written

- **ChatGPT's Supabase connection wasn't tested directly.** The facts under “Checked” come from Supabase's own SQL tool (`execute_sql`) as Claude uses it, and assume ChatGPT's connection works the same way.
- **Whether a song editor can link a hymn text and tune by hand.** The code shows only the automatic fill linking them.
- The `do` block was tested on a local database with fake data, not on production.

## Checked on 2026-12-11

- **The connection runs as `postgres`.** That's the admin role: it bypasses row-level security and the read-only block on SingJam's own connector (migration 274). That's why section 8 matters: nothing in the database enforces it.
- **`raise notice` output isn't returned.** A `do` block returns an empty result.
- **Several statements in one call are accepted, but only the last one's rows are returned.**
- **Local tests with fake data:** a good insert; a missing language tag and a tag beside its parent, each rolling the whole insert back; a repeat run stopped by the duplicate check; and a read-back by id that returns the right song when two songs share a title.

## Changes

- **Version 2, 2026-12-11:** look for a first line and hook on every song, and save each only once verified; a missing language tag is now refused; the song's id is generated first and passed into the block, and the read-back looks the song up by that id (the SQL tool doesn't show `raise notice`); added what was checked about the SQL tool.
- **Version 1, 2026-12-11:** first version.
