-- After-merge check for Stack D (ENG-284, migrations 321 and 322). Read-only: run it in the
-- production SQL editor on the day of the merge (day 0), the next day (day 1) and seven
-- days later (day 7). It returns one table of labelled numbers, no member data. Save
-- day 0's output in the 7-day check task, since day 7 compares against it.
--
-- Pass/fail:
--   index         every *mismatch* and *missing* row is 0, and index rows = songs
--                 (day 1 and day 7)
--   browse_songs  (total_ms now - day 0) / (calls now - day 0) under 50 ms. The
--                 statistics run from their last reset (months back), so the mean_ms row
--                 still holds the old code's calls; only the change since day 0 measures
--                 the new code. pg_stat_statements has no median; the mean sits above it
--                 for timings like these, so a mean under 50 passes
--   temp          (db temp_bytes on day 7 - day 0) / 7 is under 1 GB a day. If
--                 stats_reset changed between the runs, the counters restarted: use
--                 day 7's value / days since stats_reset instead
-- Not covered here, so see the 7-day check task: swap reads (Supabase Reports, Database)
-- and statement-timeout cancellations (Supabase Logs).

with
health as (
  select 'index rows' as label, (select count(*) from public.song_search_index)::numeric as value, null::text as note
  union all select 'songs', (select count(*) from public.songs), null
  union all select 'index missing a song', (select count(*) from public.songs s
      where not exists (select 1 from public.song_search_index i where i.song_id = s.id)), 'must be 0'
  union all select 'index tags mismatch', (select count(*) from public.song_search_index i
      join public.song_tag_arrays(null) t on t.song_id = i.song_id
      where (i.genres, i.languages, i.themes, i.cultures, i.forms, i.occasions, i.communities)
            is distinct from (t.genres, t.languages, t.themes, t.cultures, t.forms, t.occasions, t.communities)), 'must be 0'
  union all select 'index years mismatch', (select count(*) from public.song_search_index i
      join public.song_years(null) y on y.song_id = i.song_id where i.span is distinct from y.span), 'must be 0'
  union all select 'index popularity mismatch', (select count(*) from public.song_search_index i
      where i.popularity <> (select count(*) from public.user_songs u where u.song_id = i.song_id)), 'must be 0'
  union all select 'index tag_ids mismatch', (select count(*) from public.song_search_index i
      where i.tag_ids is distinct from coalesce((select array_agg(p.tag_id order by p.tag_id)
        from public.tag_song_pairs(null) p where p.song_id = i.song_id), '{}')), 'must be 0'
  union all select 'catalogue changes logged, last 24 h', (select count(*) from public.catalogue_changes
      where changed_at > now() - interval '24 hours'), 'one row per statement that changed catalogue data; an editor save writes a few'
),
fns(fn) as (values ('browse_songs'), ('suggest_songs_for_user'), ('browse_related'), ('members_knowing')),
stmts as (
  select f.fn,
         sum(s.calls) as calls,
         sum(s.total_exec_time) as total_ms,
         sum(s.total_exec_time) / nullif(sum(s.calls), 0) as mean_ms,
         max(s.max_exec_time) as max_ms,
         sum(s.temp_blks_written) * 8192 / 1048576.0 as temp_mb
  from fns f
  left join extensions.pg_stat_statements s
    on s.dbid = (select oid from pg_database where datname = current_database())
   -- PostgREST quotes the name ("public"."browse_songs"(...)), so allow a closing quote
   and s.query ~* ('\m' || f.fn || '"?\s*\(') and s.query !~* (f.fn || '_v[0-9]')
   and s.query !~* '^\s*(create|drop|alter)\s'
  group by f.fn
),
calls as (
  select fn || ' calls' as label, coalesce(calls, 0)::numeric as value, null::text as note from stmts
  union all select fn || ' total_ms', round(coalesce(total_ms, 0)::numeric, 1),
    case when fn = 'browse_songs' then '(total_ms - day 0) / (calls - day 0): under 50' end from stmts
  union all select fn || ' mean_ms', round(mean_ms::numeric, 1), 'since the statistics were reset' from stmts
  union all select fn || ' max_ms', round(max_ms::numeric, 1), null from stmts
  union all select fn || ' temp_mb', round(temp_mb::numeric, 1), null from stmts
),
db as (
  select 'db temp_bytes' as label, temp_bytes::numeric as value, 'day 7 minus day 0, over 7: under 1 GB a day' as note
    from pg_stat_database where datname = current_database()
  union all select 'db temp_files', temp_files, null from pg_stat_database where datname = current_database()
  union all select 'db stats_reset (epoch s)', extract(epoch from stats_reset)::numeric,
    to_char(stats_reset, 'YYYY-MM-DD HH24:MI TZ') from pg_stat_database where datname = current_database()
  union all select 'statements stats_reset (epoch s)', extract(epoch from stats_reset)::numeric,
    to_char(stats_reset, 'YYYY-MM-DD HH24:MI TZ') from extensions.pg_stat_statements_info
  union all select 'now (epoch s)', extract(epoch from now())::numeric, to_char(now(), 'YYYY-MM-DD HH24:MI TZ')
)
select label, value, note from (
  select 1 as part, row_number() over () as n, * from health
  union all select 2, row_number() over (order by label), * from calls
  union all select 3, row_number() over (), * from db
) x
order by part, n;
