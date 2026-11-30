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
-- 3. Usuls. Migrations run in one session on a fresh database, so this helper
-- takes a name of its own (256's pg_temp.tag and pg_temp.under still exist).
create or replace function pg_temp.add_usul(p_name text, p_aliases text[])
returns void language plpgsql as $$
declare v uuid;
begin
  select id into v from public.tags where type = 'rhythm' and lower(name) = lower(p_name);
  if v is null then
    insert into public.tags (type, name, slug, is_top_level, aliases)
    values ('rhythm', p_name, public.tag_slug(p_name), false, p_aliases) returning id into v;
  end if;
  insert into public.tag_relations (tag_id, related_tag_id, kind)
  select v, id, 'parent' from public.tags where type = 'rhythm' and name = 'Usul'
  on conflict do nothing;
end $$;

select pg_temp.add_usul('Yürük Semai', array['Yuruk Semai', 'Yürük Semâî']);
select pg_temp.add_usul('Devr-i Hindi', array['Devri Hindi', 'Devr-i Hindî']);
select pg_temp.add_usul('Türk Aksağı', array['Turk Aksagi', 'Türk Aksak']);
select pg_temp.add_usul('Devr-i Turan', array['Devri Turan', 'Devr-i Turân']);
select pg_temp.add_usul('Evfer', array[]::text[]);
