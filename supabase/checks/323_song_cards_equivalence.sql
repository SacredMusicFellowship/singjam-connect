-- Equivalence check for migration 323 (ENG-303). Read-only. Run it in the SQL editor just
-- before applying 323 and again just after: every fingerprint must be the same both times
-- (if someone edits the catalogue in between, run both again). The times should drop for 0,
-- 1 and 20 songs, and stay about the same for 200. Its only output is labels, counts,
-- fingerprints and times.
--
-- Every song's card is compared in one call. The one-at-a-time calls use a fixed sample of
-- 300 songs, half of them linked to a tune or text: before 323, calling them for every song
-- would take several minutes on production. Expect about a minute before 323 and less after.
-- Run it at a quiet time.
--
-- Finish both runs before applying migration 326: it changes which related songs are listed
-- and their order, so the melodies fingerprint would differ. `supabase db push` applies every
-- waiting migration, so push 323 from a branch that doesn't have 326 yet.

set statement_timeout = '5min';

create or replace function pg_temp.average_ms(p_ids uuid[]) returns numeric language plpgsql as $$
declare
  t0 timestamptz;
  total numeric := 0;
begin
  perform count(card) from public.song_cards(p_ids);
  for i in 1..10 loop
    t0 := clock_timestamp();
    perform count(card) from public.song_cards(p_ids);
    total := total + extract(epoch from clock_timestamp() - t0) * 1000;
  end loop;
  return round(total / 10, 2);
end $$;

with
sample as materialized (
  select id from (
    select id, row_number() over (partition by tune_id is null and text_id is null order by md5(id::text)) as n
    from public.songs
  ) s where n <= 150
),
one_by_one as (
  select 'cards, one song at a time' as label, count(*) as n, md5(string_agg(c::text, '|' order by c.song_id)) as fingerprint
  from sample s cross join lateral public.song_cards(array[s.id]) c
),
all_at_once as (
  select 'cards, all songs at once', count(*), md5(string_agg(c::text, '|' order by c.song_id))
  from public.song_cards(array(select id from public.songs)) c
),
melodies as (
  select 'melodies, one song at a time', count(*), md5(string_agg(public.song_melodies(s.id)::text, '|' order by s.id))
  from sample s
),
times as (
  select format('average ms for %s songs', k) as label, k as n,
         pg_temp.average_ms(array(select id from public.songs order by md5(id::text) limit k))::text as fingerprint
  from unnest(array[0, 1, 20, 200]) k
)
select * from one_by_one union all select * from all_at_once union all select * from melodies union all select * from times;

reset statement_timeout;
