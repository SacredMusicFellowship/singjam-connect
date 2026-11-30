-- Migration 261: search reads the Turkish dotless ı as i, and finds tags.
--
-- 1. search_normalize (as in 238) reads ı as i, as tag_slug does since 258.
--    ı has no decomposed form, so "Mısri" normalized to "mısri" and typing
--    "Misri" found none of Niyazi Mısri's songs. No index or stored column
--    uses search_normalize, so nothing needs rebuilding.
-- 2. search_browse_entities (as in 259) also returns tags — genres, forms,
--    communities, maqams, usuls and the rest — matched on their name or any
--    alias, so "Hicaz", "Hijaz", "Ilahi" and "Cerrahi" open their pages. A
--    tag counts its songs as its page does (tag_song_pairs, 228). It gains a
--    family column: a maqam or usul's family ("Maqam", "Usul"), shown on the
--    card in place of "Mode" or "Rhythm".
-- 3. Usuls common in ilahis join the list: Yürük Semai, Devr-i Hindi, Türk
--    Aksağı, Devr-i Turan and Evfer.

-- 1. search_normalize
create or replace function public.search_normalize(s text)
returns text
language sql immutable parallel safe
as $$
  select regexp_replace(
    lower(normalize(translate(s, 'ı', 'i'), NFKD)),
    '[\u0001-\u001f!-/:-@[-`{-\u009f¡-¿×÷̀-֑ͯ-ׇ׳״؀-؟ـً-ٟ٪-٭ٰ۔ۖ-ۭ᪰-᫿᷀-᷿‐-⁞⃐-⃿、-〿︠-︯]',
    '', 'g')
$$;

-- 2. search_browse_entities: as in 259, plus tags. The return type changes, so drop first.
drop function if exists public.search_browse_entities(text, integer);

create function public.search_browse_entities(q text, limit_n integer default 5)
returns table (kind text, key text, name text, song_count integer, family text)
language plpgsql stable security definer
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
#variable_conflict use_column
declare
  nq text := nullif(btrim(public.search_normalize(q)), '');
begin
  if nq is null then return; end if;
  return query
  with people_m as (
    select p.id, coalesce(p.slug, p.name) as key, p.name, n
    from public.people p, public.search_normalize(p.name) n
    where n like '%' || nq || '%' and p.name <> 'Traditional'
  ),
  artists_m as (
    select a.id, coalesce(a.slug, a.name) as key, a.name, n
    from public.artists a, public.search_normalize(a.name) n
    where n like '%' || nq || '%'
  ),
  shows_m as (
    select pr.id, pr.slug as key, pr.name, n
    from public.productions pr, public.search_normalize(pr.name) n
    where n like '%' || nq || '%'
  ),
  tunes_m as (
    select tu.id, tu.slug as key, tu.name, n
    from public.tunes tu, public.search_normalize(tu.name) n
    where tu.name is not null and n like '%' || nq || '%'
  ),
  -- A text matches on its title or any other title it goes by.
  texts_m as (
    select tx.id, tx.slug as key, tx.title as name, public.search_normalize(tx.title) as title_n, min(m.rank) as rank
    from public.texts tx
    cross join lateral (
      select tx.title union all select tt.title from public.text_titles tt where tt.text_id = tx.id
    ) t(title)
    cross join lateral (select public.search_normalize(t.title) as n) nn
    cross join lateral (select case when nn.n = nq then 0 when nn.n like nq || '%' or nn.n like '% ' || nq || '%' then 1 else 2 end as rank) m
    where nn.n like '%' || nq || '%'
    group by tx.id, tx.slug, tx.title
  ),
  -- A tag matches on its name or any alias ("Hijaz" finds Hicaz).
  tags_m as (
    select tg.id, tg.type, tg.slug as key, tg.name, public.search_normalize(tg.name) as name_n, min(m.rank) as rank
    from public.tags tg
    cross join lateral (select tg.name union all select unnest(coalesce(tg.aliases, array[]::text[]))) t(label)
    cross join lateral (select public.search_normalize(t.label) as n) nn
    cross join lateral (select case when nn.n = nq then 0 when nn.n like nq || '%' or nn.n like '% ' || nq || '%' then 1 else 2 end as rank) m
    where tg.slug is not null and nn.n like '%' || nq || '%'
    group by tg.id, tg.type, tg.slug, tg.name
  ),
  candidates as (
    select 'person'::text as kind, m.key, m.name, m.n, null::int as rank, c.song_count, null::text as only_title, null::text as family
    from people_m m
    join (
      select w.person_id, count(distinct w.song_id)::int as song_count
      from (select sc.person_id, sc.song_id from public.song_composers sc
            union all select sl.person_id, sl.song_id from public.song_lyricists sl) w
      where w.person_id in (select id from people_m)
      group by w.person_id
    ) c on c.person_id = m.id
    union all
    select 'artist', m.key, m.name, m.n, null, c.song_count, null, null
    from artists_m m
    join (
      -- An artist's own recordings and those of the duo and group credits it's in.
      select x.artist_id, count(distinct sra.song_id)::int as song_count
      from (select am.id as artist_id, am.id as credit_id from artists_m am
            union all
            select mem.member_id, mem.group_id from public.artist_members mem
            where mem.member_id in (select id from artists_m)) x
      join public.song_recording_artists sra on sra.artist_id = x.credit_id
      group by x.artist_id
    ) c on c.artist_id = m.id
    union all
    select 'show', m.key, m.name, m.n, null, c.song_count, null, null
    from shows_m m
    join (
      select sp.production_id, count(distinct sp.song_id)::int as song_count
      from public.song_productions sp
      where sp.production_id in (select id from shows_m)
      group by sp.production_id
    ) c on c.production_id = m.id
    union all
    select 'tune', m.key, m.name, m.n, null, c.song_count, c.only_title, null
    from tunes_m m
    join (
      select s.tune_id, count(*)::int as song_count, public.search_normalize(min(s.title)) as only_title
      from public.songs s
      where s.tune_id in (select id from tunes_m)
      group by s.tune_id
    ) c on c.tune_id = m.id
    union all
    select 'text', m.key, m.name, m.title_n, m.rank, c.song_count, c.only_title, null
    from texts_m m
    join (
      select s.text_id, count(*)::int as song_count, public.search_normalize(min(s.title)) as only_title
      from public.songs s
      where s.text_id in (select id from texts_m)
      group by s.text_id
    ) c on c.text_id = m.id
    union all
    select m.type, m.key, m.name, m.name_n, m.rank, c.song_count, null,
      case when m.type in ('mode', 'rhythm') then (
        select p.name from public.tag_relations r join public.tags p on p.id = r.related_tag_id
        where r.tag_id = m.id and r.kind = 'parent' order by p.name limit 1
      ) end
    from tags_m m
    join (
      select tp.tag_id, count(*)::int as song_count
      -- Never null: a null list means every tag.
      from public.tag_song_pairs((select coalesce(array_agg(id), array[]::uuid[]) from tags_m)) tp
      group by tp.tag_id
    ) c on c.tag_id = m.id
  )
  select c.kind, c.key, c.name, c.song_count, c.family
  from candidates c
  cross join lateral (
    select coalesce(c.rank, case when c.n = nq then 0 when c.n like nq || '%' or c.n like '% ' || nq || '%' then 1 else 2 end) as rank
  ) r
  -- Only tunes and texts have only_title; "= c.n" on a null left out every
  -- songwriter, artist and show with exactly one song.
  where not (c.song_count = 1 and c.only_title is not distinct from c.n)
  order by r.rank, c.song_count desc, c.name, c.kind, c.key
  limit least(greatest(limit_n, 0), 20);
end;
$$;

revoke execute on function public.search_browse_entities(text, integer) from public;
grant execute on function public.search_browse_entities(text, integer) to anon, authenticated, service_role;

-- 3. Usuls
create function pg_temp.tag(p_type text, p_name text, p_aliases text[])
returns uuid language plpgsql as $$
declare v uuid;
begin
  select id into v from public.tags where type = p_type and lower(name) = lower(p_name);
  if v is null then
    insert into public.tags (type, name, slug, is_top_level, aliases)
    values (p_type, p_name, public.tag_slug(p_name), false, p_aliases) returning id into v;
  end if;
  return v;
end $$;
create function pg_temp.under(p_child uuid, p_type text, p_parent text)
returns void language sql as $$
  insert into public.tag_relations (tag_id, related_tag_id, kind)
  select p_child, id, 'parent' from public.tags where type = p_type and name = p_parent
  on conflict do nothing;
$$;

select pg_temp.under(pg_temp.tag('rhythm', 'Yürük Semai', array['Yuruk Semai', 'Yürük Semâî']), 'rhythm', 'Usul');
select pg_temp.under(pg_temp.tag('rhythm', 'Devr-i Hindi', array['Devri Hindi', 'Devr-i Hindî']), 'rhythm', 'Usul');
select pg_temp.under(pg_temp.tag('rhythm', 'Türk Aksağı', array['Turk Aksagi', 'Türk Aksak']), 'rhythm', 'Usul');
select pg_temp.under(pg_temp.tag('rhythm', 'Devr-i Turan', array['Devri Turan', 'Devr-i Turân']), 'rhythm', 'Usul');
select pg_temp.under(pg_temp.tag('rhythm', 'Evfer', array[]::text[]), 'rhythm', 'Usul');
