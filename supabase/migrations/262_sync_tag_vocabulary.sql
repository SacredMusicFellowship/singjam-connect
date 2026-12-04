-- The tag vocabulary as it stands on prod after the November 2026 tag clean-up, which was
-- applied there by hand. A fresh database (local, CI, e2e) now gets the same tags, aliases and
-- hierarchy, so the enrichment vocabulary in packages/core can be checked against it.
-- Everything up to the language aliases at the end is already true on prod, so is a no-op there.

-- New tags.
insert into public.tags (type, name, aliases, is_top_level)
select v.type, v.name, v.aliases, v.top
from (values
  ('culture', 'Bahamian', '{}'::text[], false),
  ('culture', 'Cameroonian', '{}'::text[], false),
  ('culture', 'Caribbean', array['West Indian']::text[], true),
  ('culture', 'Celtic', '{}'::text[], true),
  ('culture', 'Icelandic', '{}'::text[], false),
  ('culture', 'Iranian (Persian)', array['Persian', 'Iranian']::text[], true),
  ('culture', 'Louisiana Creole', array['Creole']::text[], false),
  ('culture', 'Nordic', array['Scandinavian']::text[], true),
  ('genre', 'Cajun & Zydeco', array['Cajun', 'Zydeco']::text[], false),
  ('genre', 'Film & TV', array['Film', 'TV', 'Movie', 'Television', 'Soundtrack']::text[], false),
  ('theme', 'Exile & Migration', array['Exile', 'Immigration', 'Emigration', 'Migration']::text[], true),
  ('theme', 'Heartbreak', '{}'::text[], false),
  ('theme', 'Labor & Unions', array['Labor', 'Unions', 'Labor movement']::text[], false),
  ('theme', 'Loneliness', '{}'::text[], true),
  ('theme', 'Wandering', '{}'::text[], true)
) as v(type, name, aliases, top)
where not exists (select 1 from public.tags t where t.type = v.type and t.name = v.name);

-- Aliases and top-level flags that changed.
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Aboriginal Australian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Argentine';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Brazilian';
update public.tags set aliases = '{}'::text[], is_top_level = true where type = 'culture' and name = 'Canadian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Chilean';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Colombian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Cuban';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Danish';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Ethiopian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Finnish';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Ghanaian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Haitian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Irish';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Jamaican';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Kenyan';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Mexican';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Māori';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Nigerian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Norwegian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Peruvian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Puerto Rican';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Scottish';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Swedish';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Trinidadian';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Venezuelan';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Welsh';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Yoruba';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'culture' and name = 'Zulu';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'form' and name = 'Lined hymn';
update public.tags set aliases = array['Forebitter']::text[], is_top_level = true where type = 'form' and name = 'Sea song';
update public.tags set aliases = array['Sea Shanty', 'Sea Shanties']::text[], is_top_level = false where type = 'form' and name = 'Shanty';
update public.tags set aliases = array['Emo']::text[], is_top_level = false where type = 'genre' and name = 'Alternative Rock';
update public.tags set aliases = '{}'::text[], is_top_level = true where type = 'genre' and name = 'Calypso';
update public.tags set aliases = array['Roots Rock']::text[], is_top_level = false where type = 'genre' and name = 'Folk Rock';
update public.tags set aliases = array['Bossa Nova', 'MPB', 'Son Cubano', 'Salsa', 'Flamenco', 'Brazilian', 'Cuban']::text[], is_top_level = true where type = 'genre' and name = 'Latin';
update public.tags set aliases = '{}'::text[], is_top_level = true where type = 'genre' and name = 'Reggae';
update public.tags set aliases = '{}'::text[], is_top_level = true where type = 'genre' and name = 'Ska';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'theme' and name = 'Faith';
update public.tags set aliases = '{}'::text[], is_top_level = false where type = 'theme' and name = 'Romance';

-- Retired tags: songs, jams, tunes and texts move to the tag that now carries the old name as an
-- alias (Film -> Film & TV, Scandinavian -> Nordic), then the old tag goes.
create temporary table retired_tags_262 on commit drop as
select old.id as old_id, new.id as new_id
from (values
  ('culture', 'Creole'),
  ('culture', 'Scandinavian'),
  ('genre', 'Bossa Nova'),
  ('genre', 'Cajun'),
  ('genre', 'Caribbean'),
  ('genre', 'Celtic'),
  ('genre', 'Circle Songs'),
  ('genre', 'Emo'),
  ('genre', 'Film'),
  ('genre', 'Flamenco'),
  ('genre', 'Heartland Rock'),
  ('genre', 'Israeli Folk'),
  ('genre', 'Opera & Operetta'),
  ('genre', 'Roots Rock'),
  ('genre', 'Salsa'),
  ('genre', 'Southern Gospel'),
  ('genre', 'TV'),
  ('genre', 'Zydeco'),
  ('theme', 'Exile'),
  ('theme', 'Immigration'),
  ('theme', 'Labor')
) as v(type, name)
join public.tags old on old.type = v.type and old.name = v.name
left join public.tags new on new.type = old.type and new.id <> old.id and old.name = any(new.aliases);

insert into public.song_tags (song_id, tag_id, context)
select st.song_id, r.new_id, st.context from public.song_tags st join retired_tags_262 r on r.old_id = st.tag_id where r.new_id is not null
on conflict do nothing;
insert into public.jam_tags (jam_id, tag_id)
select jt.jam_id, r.new_id from public.jam_tags jt join retired_tags_262 r on r.old_id = jt.tag_id where r.new_id is not null
on conflict do nothing;
insert into public.tune_tags (tune_id, tag_id)
select tt.tune_id, r.new_id from public.tune_tags tt join retired_tags_262 r on r.old_id = tt.tag_id where r.new_id is not null
on conflict do nothing;
insert into public.text_tags (text_id, tag_id)
select tt.text_id, r.new_id from public.text_tags tt join retired_tags_262 r on r.old_id = tt.tag_id where r.new_id is not null
on conflict do nothing;
delete from public.tags where id in (select old_id from retired_tags_262);

-- Links the clean-up removed between tags that stay.
delete from public.tag_relations r using public.tags a, public.tags b
where r.tag_id = a.id and r.related_tag_id = b.id and r.kind = 'parent'
  and a.type = 'genre' and a.name = 'Country' and b.type = 'genre' and b.name = 'Americana';
delete from public.tag_relations r using public.tags a, public.tags b
where r.tag_id = a.id and r.related_tag_id = b.id and r.kind = 'related'
  and a.type = 'culture' and a.name = 'Puerto Rican' and b.type = 'culture' and b.name = 'Latin American';

-- Links the clean-up added.
insert into public.tag_relations (tag_id, related_tag_id, kind)
select a.id, b.id, v.kind
from (values
  ('culture', 'Aboriginal Australian', 'culture', 'Australian', 'parent'),
  ('culture', 'Argentine', 'culture', 'Latin American', 'parent'),
  ('culture', 'Bahamian', 'culture', 'Caribbean', 'parent'),
  ('culture', 'Brazilian', 'culture', 'Latin American', 'parent'),
  ('culture', 'Cameroonian', 'culture', 'West African', 'parent'),
  ('culture', 'Chilean', 'culture', 'Latin American', 'parent'),
  ('culture', 'Colombian', 'culture', 'Latin American', 'parent'),
  ('culture', 'Cuban', 'culture', 'Caribbean', 'parent'),
  ('culture', 'Cuban', 'culture', 'Latin American', 'parent'),
  ('culture', 'Danish', 'culture', 'Nordic', 'parent'),
  ('culture', 'Ethiopian', 'culture', 'East African', 'parent'),
  ('culture', 'Finnish', 'culture', 'Nordic', 'parent'),
  ('culture', 'Ghanaian', 'culture', 'West African', 'parent'),
  ('culture', 'Haitian', 'culture', 'Caribbean', 'parent'),
  ('culture', 'Icelandic', 'culture', 'Nordic', 'parent'),
  ('culture', 'Irish', 'culture', 'Celtic', 'parent'),
  ('culture', 'Jamaican', 'culture', 'Caribbean', 'parent'),
  ('culture', 'Kenyan', 'culture', 'East African', 'parent'),
  ('culture', 'Louisiana Creole', 'culture', 'American', 'parent'),
  ('culture', 'Mexican', 'culture', 'Latin American', 'parent'),
  ('culture', 'Māori', 'culture', 'New Zealand', 'parent'),
  ('culture', 'Nigerian', 'culture', 'West African', 'parent'),
  ('culture', 'Norwegian', 'culture', 'Nordic', 'parent'),
  ('culture', 'Peruvian', 'culture', 'Latin American', 'parent'),
  ('culture', 'Puerto Rican', 'culture', 'Caribbean', 'parent'),
  ('culture', 'Puerto Rican', 'culture', 'Latin American', 'parent'),
  ('culture', 'Scottish', 'culture', 'Celtic', 'parent'),
  ('culture', 'Swedish', 'culture', 'Nordic', 'parent'),
  ('culture', 'Trinidadian', 'culture', 'Caribbean', 'parent'),
  ('culture', 'Venezuelan', 'culture', 'Latin American', 'parent'),
  ('culture', 'Welsh', 'culture', 'Celtic', 'parent'),
  ('culture', 'Yoruba', 'culture', 'West African', 'parent'),
  ('culture', 'Zulu', 'culture', 'South African', 'parent'),
  ('form', 'Lined hymn', 'form', 'Hymn', 'parent'),
  ('form', 'Shanty', 'form', 'Sea song', 'parent'),
  ('form', 'Shanty', 'form', 'Work song', 'parent'),
  ('genre', 'Cajun & Zydeco', 'genre', 'Americana', 'parent'),
  ('genre', 'Cajun & Zydeco', 'genre', 'Folk', 'parent'),
  ('genre', 'Film & TV', 'genre', 'Stage & Screen', 'parent'),
  ('theme', 'Faith', 'theme', 'Spirituality', 'parent'),
  ('theme', 'Heartbreak', 'theme', 'Love', 'parent'),
  ('theme', 'Labor & Unions', 'theme', 'Work', 'parent'),
  ('theme', 'Romance', 'theme', 'Love', 'parent'),
  ('culture', 'Caribbean', 'culture', 'Latin American', 'related'),
  ('form', 'Circle song', 'occasion', 'Song circle', 'related'),
  ('genre', 'Calypso', 'culture', 'Trinidadian', 'related'),
  ('genre', 'Latin', 'culture', 'Brazilian', 'related'),
  ('genre', 'Reggae', 'culture', 'Jamaican', 'related'),
  ('genre', 'Ska', 'culture', 'Jamaican', 'related')
) as v(a_type, a_name, b_type, b_name, kind)
join public.tags a on a.type = v.a_type and a.name = v.a_name
join public.tags b on b.type = v.b_type and b.name = v.b_name
on conflict do nothing;

-- Language names enrichment may give for a language we hold under another name, so the fill
-- tags the song with ours instead of adding a second language (Tagalog, Filipino).
update public.tags t set aliases = array(select distinct unnest(t.aliases || v.aliases) order by 1)
from (values
  ('Filipino', array['Tagalog']),
  ('Mandarin', array['Mandarin Chinese']),
  ('Jamaican Patois', array['Patois', 'Jamaican Creole']),
  ('Church Slavonic', array['Old Church Slavonic']),
  ('Irish', array['Irish Gaelic'])
) as v(name, aliases)
where t.type = 'language' and t.name = v.name;
