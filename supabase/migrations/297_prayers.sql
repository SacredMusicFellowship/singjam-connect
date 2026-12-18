-- Prayer pages. A prayer (the Kaddish, the Magnificat) or a part of a service
-- (Kabbalat Shabbat, the Torah service) is a row in public.prayers, grouped under
-- a parent ("Mass", "Shabbat") as a psalm sits in its book. A liturgy source on a
-- song or a text points at its prayer (prayer_id), quoted or "after" it as
-- scripture sources are, so a prayer's page lists every song that sings it.
--
-- song_lyricists.part: 'text' for who wrote the words a song sets, 'added' for
-- someone who added their own lines to a text (Elana Jagoda's English verses in
-- her Oseh Shalom). Cards credit the text, then the added words.
--
-- song_cards sends the quoted prayers (card_identity.prayers, replacing 296's
-- service) and the added words (card_identity.added_words); card_identity.words
-- is now the text's own writers.

create table if not exists public.prayers (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  aliases    text[] not null default '{}',
  tradition  text not null check (tradition in ('jewish', 'christian')),
  parent_id  uuid references public.prayers(id) on delete restrict,
  sort       int not null default 0,
  notes      text,
  created_at timestamptz not null default now()
);

alter table public.prayers enable row level security;
drop policy if exists "prayers are public" on public.prayers;
create policy "prayers are public" on public.prayers for select using (true);

grant select on public.prayers to anon;
grant select, insert, update, delete on public.prayers to authenticated;
grant select, insert, update, delete on public.prayers to service_role;
select public.block_connector_writes('public.prayers');

alter table public.song_sources add column if not exists prayer_id uuid references public.prayers(id) on delete set null;
alter table public.text_sources add column if not exists prayer_id uuid references public.prayers(id) on delete set null;
create index if not exists song_sources_prayer_idx on public.song_sources (prayer_id) where prayer_id is not null;
create index if not exists text_sources_prayer_idx on public.text_sources (prayer_id) where prayer_id is not null;
alter table public.song_sources drop constraint if exists song_sources_check;
alter table public.song_sources add constraint song_sources_check check (book is not null or citation is not null or prayer_id is not null);
alter table public.text_sources drop constraint if exists text_sources_check;
alter table public.text_sources add constraint text_sources_check check (book is not null or citation is not null or prayer_id is not null);

alter table public.song_lyricists add column if not exists part text not null default 'text' check (part in ('text', 'added'));

-- The prayers, each group's prayers in service order.
create or replace function pg_temp.prayer(p_slug text, p_name text, p_tradition text, p_parent text, p_sort int, p_notes text, p_aliases text[] default '{}')
returns void language sql as $$
  insert into public.prayers (slug, name, tradition, parent_id, sort, notes, aliases)
  values (p_slug, p_name, p_tradition, (select id from public.prayers where slug = p_parent), p_sort, p_notes, p_aliases)
  on conflict (slug) do update set name = excluded.name, tradition = excluded.tradition, parent_id = excluded.parent_id,
    sort = excluded.sort, notes = excluded.notes, aliases = excluded.aliases;
$$;

select pg_temp.prayer('jewish-services', 'Prayer services', 'jewish', null, 10, 'The prayers said in synagogue services, morning and evening.');
select pg_temp.prayer('shema', 'Shema', 'jewish', 'jewish-services', 11, 'The declaration of faith, “Hear, O Israel”, with its blessings, said morning and evening.', array['Shema Yisrael', 'Sh''ma']);
select pg_temp.prayer('amidah', 'Amidah', 'jewish', 'jewish-services', 12, 'The standing prayer at the heart of every service, ending with a prayer for peace.', array['Shemoneh Esrei', 'Tefilah']);
select pg_temp.prayer('torah-service', 'Torah service', 'jewish', 'jewish-services', 13, 'Taking the Torah scroll from the ark, reading from it, and returning it.', array['Torah reading']);
select pg_temp.prayer('aleinu', 'Aleinu', 'jewish', 'jewish-services', 14, 'The prayer near the end of every service.', array['Alenu']);
select pg_temp.prayer('kaddish', 'Kaddish', 'jewish', 'jewish-services', 15, 'The prayer in praise of God that closes sections of the service, ending “Oseh shalom”.', array['Kadish']);
select pg_temp.prayer('concluding-hymns', 'Concluding hymns', 'jewish', 'jewish-services', 16, 'Hymns that end a service, such as Adon Olam, Yigdal and Ein Keloheinu.');
select pg_temp.prayer('shabbat', 'Shabbat', 'jewish', null, 20, 'Prayers and songs that welcome, keep and end Shabbat.', array['Sabbath']);
select pg_temp.prayer('kabbalat-shabbat', 'Kabbalat Shabbat', 'jewish', 'shabbat', 21, 'The Friday-evening service welcoming Shabbat.', array['Welcoming Shabbat']);
select pg_temp.prayer('shabbat-table', 'Shabbat table', 'jewish', 'shabbat', 22, 'Songs and blessings at the Shabbat meal, including the zemirot.', array['Zemirot']);
select pg_temp.prayer('havdalah', 'Havdalah', 'jewish', 'shabbat', 23, 'The blessings that end Shabbat on Saturday night.');
select pg_temp.prayer('jewish-festivals', 'Festivals and home', 'jewish', null, 30, 'Prayers for festivals and for the home.');
select pg_temp.prayer('hallel', 'Hallel', 'jewish', 'jewish-festivals', 31, 'Psalms 113–118, sung on festivals and new moons.');
select pg_temp.prayer('passover-seder', 'Passover Seder', 'jewish', 'jewish-festivals', 32, 'The Haggadah, read and sung at the Passover meal.', array['Haggadah', 'Seder']);
select pg_temp.prayer('chanukah-candle-lighting', 'Chanukah candle lighting', 'jewish', 'jewish-festivals', 33, 'The blessings and songs for lighting the Chanukah candles.', array['Hanukkah candle lighting']);
select pg_temp.prayer('birkat-hamazon', 'Birkat Hamazon', 'jewish', 'jewish-festivals', 34, 'The blessing after meals.', array['Grace after meals', 'Benching']);
select pg_temp.prayer('mass', 'Mass', 'christian', null, 40, 'The parts of the Mass sung at every celebration, also sung in Anglican and Lutheran Eucharists.', array['Mass ordinary', 'Eucharist']);
select pg_temp.prayer('kyrie', 'Kyrie', 'christian', 'mass', 41, '“Lord, have mercy.”', array['Kyrie eleison', 'Lord have mercy']);
select pg_temp.prayer('gloria', 'Gloria', 'christian', 'mass', 42, '“Glory to God in the highest.”', array['Gloria in excelsis Deo']);
select pg_temp.prayer('creed', 'Creed', 'christian', 'mass', 43, 'The Nicene Creed, “I believe in one God.”', array['Credo', 'Nicene Creed']);
select pg_temp.prayer('sanctus', 'Sanctus', 'christian', 'mass', 44, '“Holy, holy, holy Lord.”', array['Holy holy holy']);
select pg_temp.prayer('agnus-dei', 'Agnus Dei', 'christian', 'mass', 45, '“Lamb of God,” ending “dona nobis pacem.”', array['Lamb of God']);
select pg_temp.prayer('canticles', 'Canticles', 'christian', null, 50, 'Songs from scripture and the early church sung at morning and evening prayer.');
select pg_temp.prayer('magnificat', 'Magnificat', 'christian', 'canticles', 51, 'The Song of Mary (Luke 1:46–55), sung at evening prayer.', array['Song of Mary', 'My soul magnifies the Lord']);
select pg_temp.prayer('benedictus', 'Benedictus', 'christian', 'canticles', 52, 'The Song of Zechariah (Luke 1:68–79), sung at morning prayer.', array['Song of Zechariah']);
select pg_temp.prayer('nunc-dimittis', 'Nunc Dimittis', 'christian', 'canticles', 53, 'The Song of Simeon (Luke 2:29–32), sung at evening and night prayer.', array['Song of Simeon']);
select pg_temp.prayer('te-deum', 'Te Deum', 'christian', 'canticles', 54, '“We praise thee, O God,” a hymn of thanksgiving.', array['Te Deum laudamus', 'We praise thee O God']);
select pg_temp.prayer('christian-prayers', 'Prayers and doxologies', 'christian', null, 60, 'Prayers and short hymns of praise sung across Christian traditions.');
select pg_temp.prayer('lords-prayer', 'Lord''s Prayer', 'christian', 'christian-prayers', 61, 'The prayer Jesus taught, “Our Father.”', array['Our Father', 'Pater Noster']);
select pg_temp.prayer('ave-maria', 'Ave Maria', 'christian', 'christian-prayers', 62, '“Hail Mary.”', array['Hail Mary']);
select pg_temp.prayer('doxology', 'Doxology', 'christian', 'christian-prayers', 63, '“Praise God, from whom all blessings flow.”', array['Common Doxology', 'Old Hundredth doxology']);
select pg_temp.prayer('gloria-patri', 'Gloria Patri', 'christian', 'christian-prayers', 64, '“Glory be to the Father.”', array['Glory Be', 'Lesser Doxology']);

create or replace function public.save_song(p_song_id uuid, p jsonb)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  f jsonb := coalesce(p->'fields', '{}'::jsonb);
  ids uuid[];
  rec jsonb;
  artist uuid;
  pos int := 0;
  prod jsonb;
  prod_id uuid;
  prod_year int;
  updated int;
  result text;
  ty text;
  ctx text;
  tag_spec jsonb;
  tag_id uuid;
  legacy_types text[] := array[]::text[];
begin
  if coalesce(trim(f->>'title'), '') = '' then
    raise exception 'Title is required.' using errcode = '22023';
  end if;

  update public.songs set
    title           = trim(f->>'title'),
    display_artist  = nullif(trim(f->>'display_artist'), ''),
    first_line      = nullif(trim(f->>'first_line'), ''),
    hook            = nullif(trim(f->>'hook'), ''),
    notes           = nullif(trim(f->>'notes'), ''),
    genius_url      = nullif(trim(f->>'genius_url'), ''),
    chord_chart_url = nullif(trim(f->>'chord_chart_url'), ''),
    score_url       = case when f ? 'score_url' then nullif(trim(f->>'score_url'), '') else score_url end,
    translation_url = case when f ? 'translation_url' then nullif(trim(f->>'translation_url'), '') else translation_url end,
    year            = (f->>'year')::int,
    year_written    = (f->>'year_written')::int,
    tonality        = nullif(f->>'tonality', ''),
    meter           = nullif(f->>'meter', ''),
    vibe            = nullif(f->>'vibe', ''),
    known_by_recording = case when f ? 'known_by_recording' then (f->>'known_by_recording')::boolean else known_by_recording end,
    card_line       = case when f ? 'card_line' then nullif(f->>'card_line', '') else card_line end,
    text_id         = case when f ? 'text_id' then nullif(f->>'text_id', '')::uuid else text_id end,
    tune_id         = case when f ? 'tune_id' then nullif(f->>'tune_id', '')::uuid else tune_id end,
    updated_at      = now()
  where id = p_song_id;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'Song not found, or you can''t edit it.' using errcode = '42501';
  end if;
  if f ? 'notes_source' then
    update public.songs set notes_source = nullif(f->>'notes_source', '') where id = p_song_id and notes is not null;
  end if;

  -- Tags
  if p ? 'tags' then
    for ty in select jsonb_object_keys(p->'tags') loop
      if ty not in ('genre', 'theme', 'culture', 'language', 'form', 'occasion', 'community', 'mode', 'rhythm') then
        raise exception 'Unknown tag type: %', ty using errcode = '22023';
      end if;
      select coalesce(array_agg(distinct x) filter (where x is not null), '{}') into ids
        from (select public.lookup_or_create_tag(ty, n) x from jsonb_array_elements_text(coalesce(p->'tags'->ty, '[]')) n) t;
      delete from public.song_tags st using public.tags t
       where st.song_id = p_song_id and st.context = 'general' and t.id = st.tag_id and t.type = ty and st.tag_id <> all(ids);
      insert into public.song_tags (song_id, tag_id) select p_song_id, x from unnest(ids) x on conflict do nothing;
    end loop;

    foreach ctx in array array['music', 'lyrics'] loop
      tag_spec := p->(case ctx when 'music' then 'music_tag' else 'lyric_tag' end);
      if p ? (case ctx when 'music' then 'music_tag' else 'lyric_tag' end) then
        delete from public.song_tags where song_id = p_song_id and context = ctx;
        if tag_spec is not null and jsonb_typeof(tag_spec) = 'object' and nullif(trim(tag_spec->>'name'), '') is not null then
          select id into tag_id from public.tags
           where type = coalesce(tag_spec->>'type', 'culture') and lower(name) = lower(trim(tag_spec->>'name')) limit 1;
          if tag_id is null then raise exception 'Unknown tag: %', tag_spec->>'name' using errcode = '22023'; end if;
          insert into public.song_tags (song_id, tag_id, context) values (p_song_id, tag_id, ctx);
        end if;
      end if;
    end loop;
  else
    -- Old shape: each old list replaces the tags that came from that old table.
    foreach ty in array array['genres', 'themes', 'languages', 'cultures'] loop
      if p ? ty then
        select coalesce(array_agg(distinct x) filter (where x is not null), '{}') into ids
          from (select public.legacy_tag_for(ty, n) x from jsonb_array_elements_text(coalesce(p->ty, '[]')) n) t;
        delete from public.song_tags st
         where st.song_id = p_song_id and st.context = 'general' and st.tag_id <> all(ids)
           and exists (select 1 from public.tag_legacy_map m where m.tag_id = st.tag_id and m.legacy_table = ty);
        insert into public.song_tags (song_id, tag_id) select p_song_id, x from unnest(ids) x on conflict do nothing;
      end if;
    end loop;

    if p ? 'music_culture' or p ? 'lyric_culture' then
      delete from public.song_tags where song_id = p_song_id and context in ('music', 'lyrics');
      foreach ctx in array array['music', 'lyrics'] loop
        if nullif(trim(p->>(case ctx when 'music' then 'music_culture' else 'lyric_culture' end)), '') is not null then
          tag_id := public.legacy_tag_for('cultures', p->>(case ctx when 'music' then 'music_culture' else 'lyric_culture' end));
          if tag_id is null then raise exception 'Unknown culture: %', p->>(case ctx when 'music' then 'music_culture' else 'lyric_culture' end) using errcode = '22023'; end if;
          insert into public.song_tags (song_id, tag_id, context) values (p_song_id, tag_id, ctx) on conflict do nothing;
        end if;
      end loop;
    end if;
  end if;

  -- Writers
  select coalesce(array_agg(distinct x), '{}') into ids from (
    select (jsonb_array_elements_text(coalesce(p->'composer_ids', '[]')))::uuid x
    union all
    select public.lookup_or_create_named('people', n) from jsonb_array_elements_text(coalesce(p->'composer_names', '[]')) n
  ) c where x is not null;
  delete from public.song_composers where song_id = p_song_id and person_id <> all(ids);
  insert into public.song_composers (song_id, person_id) select p_song_id, x from unnest(ids) x on conflict do nothing;

  select coalesce(array_agg(distinct x), '{}') into ids from (
    select (jsonb_array_elements_text(coalesce(p->'lyricist_ids', '[]')))::uuid x
    union all
    select public.lookup_or_create_named('people', n) from jsonb_array_elements_text(coalesce(p->'lyricist_names', '[]')) n
  ) l where x is not null;
  delete from public.song_lyricists where song_id = p_song_id and person_id <> all(ids);
  insert into public.song_lyricists (song_id, person_id) select p_song_id, x from unnest(ids) x on conflict do nothing;
  -- Lyricists who added their own words to a text the song sets (297).
  if p ? 'added_lyricist_ids' then
    update public.song_lyricists set part = case when person_id::text in (select jsonb_array_elements_text(p->'added_lyricist_ids')) then 'added' else 'text' end
     where song_id = p_song_id;
  end if;

  -- Recordings: removals first, so a swap at the recording cap (194) never
  -- briefly counts as one too many.
  select coalesce(array_agg(coalesce((r->>'artist_id')::uuid, public.lookup_or_create_named('artists', r->>'name')) order by ord), '{}')
    into ids
    from jsonb_array_elements(coalesce(p->'recordings', '[]')) with ordinality as t(r, ord);
  delete from public.song_recording_artists where song_id = p_song_id and artist_id <> all(array_remove(ids, null));
  for rec in select r from jsonb_array_elements(coalesce(p->'recordings', '[]')) r loop
    artist := ids[pos + 1];
    if artist is not null then
      insert into public.song_recording_artists (song_id, artist_id, year, position, youtube_url, spotify_url)
      values (p_song_id, artist, (rec->>'year')::int, pos, nullif(rec->>'youtube_url', ''), nullif(rec->>'spotify_url', ''))
      on conflict (song_id, artist_id) do update set
        year        = excluded.year,
        position    = excluded.position,
        youtube_url = excluded.youtube_url,
        spotify_url = case when rec ? 'spotify_url' then excluded.spotify_url else song_recording_artists.spotify_url end;
    end if;
    pos := pos + 1;
  end loop;

  -- Productions
  ids := '{}';
  for prod in select r from jsonb_array_elements(coalesce(p->'productions', '[]')) r loop
    prod_year := (prod->>'year')::int;
    if prod->>'id' is not null then
      prod_id := (prod->>'id')::uuid;
      update public.productions set year = prod_year where id = prod_id and year is distinct from prod_year;
    else
      select id into prod_id from public.productions where name = trim(prod->>'name') and year is not distinct from prod_year limit 1;
      if prod_id is null then
        insert into public.productions (name, year) values (trim(prod->>'name'), prod_year) returning id into prod_id;
      end if;
    end if;
    ids := ids || prod_id;
  end loop;
  delete from public.song_productions where song_id = p_song_id and production_id <> all(ids);
  insert into public.song_productions (song_id, production_id) select p_song_id, x from unnest(ids) x where x is not null on conflict do nothing;

  -- Scripture the song itself sets (its words' own sources stay on the text).
  if p ? 'sources' then
    delete from public.song_sources where song_id = p_song_id;
    insert into public.song_sources (song_id, corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation, prayer_id)
    select p_song_id, r->>'corpus', nullif(trim(r->>'book'), ''), (r->>'chapter_start')::int, (r->>'verse_start')::int,
           (r->>'chapter_end')::int, (r->>'verse_end')::int, nullif(trim(r->>'citation'), ''), coalesce(r->>'relation', 'quoted'),
           nullif(r->>'prayer_id', '')::uuid
    from jsonb_array_elements(p->'sources') r;
  end if;

  set constraints all immediate;
  select slug into result from public.songs where id = p_song_id;
  return result;
end;
$$;

revoke execute on function public.save_song(uuid, jsonb) from public, anon;
grant execute on function public.save_song(uuid, jsonb) to authenticated, service_role;

create or replace function public.song_cards(p_song_ids uuid[])
returns table (
  song_id uuid, byline text, composers text[], cultures text[], productions text[],
  recording_artists jsonb, production_credits jsonb, youtube_id text, spotify_track_id text,
  card_identity jsonb, card jsonb
)
language plpgsql stable
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
#variable_conflict use_column
begin
  return query
  with ids as (
    select distinct unnest(p_song_ids) as id
  ),
  writers as (
    select w.song_id, array_agg(distinct p.name order by p.name) as names
    from (
      select sc.song_id, sc.person_id from ids join public.song_composers sc on sc.song_id = ids.id
      union
      select sl.song_id, sl.person_id from ids join public.song_lyricists sl on sl.song_id = ids.id
    ) w
    join public.people p on p.id = w.person_id
    group by w.song_id
  ),
  shows as (
    select sp.song_id,
      array_agg(pr.name order by pr.name) as names,
      jsonb_agg(jsonb_build_object('name', pr.name, 'year', pr.year, 'slug', pr.slug) order by pr.year nulls last, pr.name) as credits
    from ids join public.song_productions sp on sp.song_id = ids.id join public.productions pr on pr.id = sp.production_id
    group by sp.song_id
  ),
  -- The video and track a card plays: the first recording that has one.
  recordings as (
    select ra.song_id,
      jsonb_agg(jsonb_build_object('name', a.name, 'year', ra.year) order by ra.position nulls last, a.name) as artists,
      (array_agg((regexp_match(ra.youtube_url, '(?:youtu\.be/|[?&]v=|/(?:embed|v|shorts)/)([a-zA-Z0-9_-]{11})'))[1]
         order by ra.position nulls last, ra.artist_id) filter (where ra.youtube_url is not null))[1] as youtube_id,
      (array_agg((regexp_match(ra.spotify_url, '/track/([a-zA-Z0-9]+)'))[1]
         order by ra.position nulls last, ra.artist_id) filter (where ra.spotify_url is not null))[1] as spotify_track_id
    from ids join public.song_recording_artists ra on ra.song_id = ids.id join public.artists a on a.id = ra.artist_id
    group by ra.song_id
  ),
  -- A song's main source on a card, from its own scripture or its words':
  -- quoted, then metrical, then paraphrase; the song's own first on a tie.
  sources as (
    select distinct on (x.song_id) x.song_id,
      jsonb_build_object('book', x.book, 'chapter_start', x.chapter_start, 'verse_start', x.verse_start,
                         'chapter_end', x.chapter_end, 'verse_end', x.verse_end, 'citation', x.citation,
                         'relation', x.relation, 'corpus', x.corpus) as source
    from (
      select ss.song_id, 0 as from_text, ss.id, ss.corpus, ss.book, ss.chapter_start, ss.verse_start, ss.chapter_end, ss.verse_end, ss.citation, ss.relation
      from ids join public.song_sources ss on ss.song_id = ids.id
      union all
      select s.id, 1, ts.id, ts.corpus, ts.book, ts.chapter_start, ts.verse_start, ts.chapter_end, ts.verse_end, ts.citation, ts.relation
      from ids join public.songs s on s.id = ids.id join public.text_sources ts on ts.text_id = s.text_id
    ) x
    where x.relation <> 'inspired'
    order by x.song_id, array_position(array['quoted', 'metrical', 'paraphrase'], x.relation), x.from_text, x.id
  ),
  prayers_quoted as (
    select x.song_id, jsonb_agg(jsonb_build_object('name', pr.name, 'slug', pr.slug) order by pr.sort, pr.name) as prayers
    from (
      select ss.song_id, ss.prayer_id
      from ids join public.song_sources ss on ss.song_id = ids.id
      where ss.prayer_id is not null and ss.relation = 'quoted'
      union
      select s.id, ts.prayer_id
      from ids join public.songs s on s.id = ids.id join public.text_sources ts on ts.text_id = s.text_id
      where ts.prayer_id is not null and ts.relation = 'quoted'
    ) x join public.prayers pr on pr.id = x.prayer_id
    group by x.song_id
  ),
  cards as (
    select
      s.id as song_id,
      b.byline,
      coalesce(w.names, '{}') as composers,
      tg.cultures,
      coalesce(sh.names, '{}') as productions,
      coalesce(r.artists, '[]'::jsonb) as recording_artists,
      coalesce(sh.credits, '[]'::jsonb) as production_credits,
      r.youtube_id,
      r.spotify_track_id,
      jsonb_build_object(
        'tune', nullif(trim(tu.name), ''),
        'tune_slug', tu.slug,
        'text_slug', tx.slug,
        'source', src.source,
        'prayers', pq.prayers,
        'added_words', (select jsonb_agg(p.name order by p.name)
             from public.song_lyricists sl join public.people p on p.id = sl.person_id where sl.song_id = s.id and sl.part = 'added'),
        'first_line', nullif(trim(s.first_line), ''),
        'hook', nullif(trim(s.hook), ''),
        'line', s.card_line,
        'origin', o.origin,
        'origin_kind', o.origin_kind,
        'origin_key', o.origin_key,
        'maqam', md.name,
        'maqam_family', md.family,
        'usul', rh.name,
        'usul_family', rh.family,
        'poets', case when md.name is not null or exists (
            select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
            where st.song_id = s.id and t.type = 'form' and t.name = 'Ilahi') then
          (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_lyricists sl join public.people p on p.id = sl.person_id where sl.song_id = s.id) end,
        'words', case when s.text_id is not null or nullif(trim(tu.name), '') is not null or not exists (
            select 1 from public.song_lyricists sl join public.song_composers sc on sc.person_id = sl.person_id
            where sl.song_id = s.id and sc.song_id = s.id and sl.part = 'text') then
          (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_lyricists sl join public.people p on p.id = sl.person_id where sl.song_id = s.id and sl.part = 'text') end,
        'music', case when s.text_id is not null or nullif(trim(tu.name), '') is not null or not exists (
            select 1 from public.song_lyricists sl join public.song_composers sc on sc.person_id = sl.person_id
            where sl.song_id = s.id and sc.song_id = s.id and sl.part = 'text') then
          coalesce(tm.names, (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_composers sc join public.people p on p.id = sc.person_id where sc.song_id = s.id)) end,
        'music_origin', mo.name,
        'music_origin_kind', mo.type,
        'music_origin_key', mo.name
      ) as card_identity
    from ids
    join public.songs s on s.id = ids.id
    join public.song_bylines(p_song_ids) b on b.song_id = s.id
    join public.song_tag_arrays(p_song_ids) tg on tg.song_id = s.id
    left join public.song_origins(p_song_ids) o on o.song_id = s.id
    left join writers w on w.song_id = s.id
    left join shows sh on sh.song_id = s.id
    left join recordings r on r.song_id = s.id
    left join public.tunes tu on tu.id = s.tune_id
    left join public.texts tx on tx.id = s.text_id
    left join sources src on src.song_id = s.id
    left join prayers_quoted pq on pq.song_id = s.id
    left join lateral (
      select jsonb_agg(p.name order by p.name) as names
      from public.tune_credits tc join public.people p on p.id = tc.person_id
      where tc.tune_id = s.tune_id and tc.role = 'composer' and p.name is distinct from tu.tune_label
      having count(*) > 0
    ) tm on true
    left join lateral (
      select t.name, t.type
      from public.tune_tags tt join public.tags t on t.id = tt.tag_id
      where tt.tune_id = s.tune_id and t.type in ('culture', 'community')
      order by (t.type = 'culture') desc, t.name limit 1
    ) mo on true
    left join lateral (
      select t.name, (select p.name from public.tag_relations r join public.tags p on p.id = r.related_tag_id
                       where r.tag_id = t.id and r.kind = 'parent' order by p.name limit 1) as family
      from public.song_tags st join public.tags t on t.id = st.tag_id
      where st.song_id = s.id and st.context = 'general' and t.type = 'mode'
      order by t.name limit 1
    ) md on true
    left join lateral (
      select t.name, (select p.name from public.tag_relations r join public.tags p on p.id = r.related_tag_id
                       where r.tag_id = t.id and r.kind = 'parent' order by p.name limit 1) as family
      from public.song_tags st join public.tags t on t.id = st.tag_id
      where st.song_id = s.id and st.context = 'general' and t.type = 'rhythm'
      order by t.name limit 1
    ) rh on true
  )
  select c.*, jsonb_build_object(
    'byline', c.byline, 'composers', c.composers, 'cultures', c.cultures,
    'recording_artists', c.recording_artists, 'card_identity', c.card_identity)
  from cards c;
end;
$$;
