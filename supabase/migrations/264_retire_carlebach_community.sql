-- Carlebach is no longer a community (Ben, 2026-12-02): people don't treat it as
-- one any more and everybody sings his tunes. What it marked becomes the
-- Contemporary Jewish genre, and the songs' community is Jewish.

insert into public.song_tags (song_id, tag_id, context)
select distinct st.song_id, g.id, 'general'
from public.song_tags st
join public.tags c on c.id = st.tag_id and c.type = 'community' and c.name = 'Carlebach'
join public.tags g on g.type = 'genre' and g.name = 'Contemporary Jewish'
on conflict do nothing;

insert into public.song_tags (song_id, tag_id, context)
select distinct st.song_id, j.id, 'general'
from public.song_tags st
join public.tags c on c.id = st.tag_id and c.type = 'community' and c.name = 'Carlebach'
join public.tags j on j.type = 'community' and j.name = 'Jewish'
on conflict do nothing;

insert into public.tune_tags (tune_id, tag_id)
select distinct tt.tune_id, g.id
from public.tune_tags tt
join public.tags c on c.id = tt.tag_id and c.type = 'community' and c.name = 'Carlebach'
join public.tags g on g.type = 'genre' and g.name = 'Contemporary Jewish'
on conflict do nothing;

insert into public.jam_tags (jam_id, tag_id)
select distinct jt.jam_id, g.id
from public.jam_tags jt
join public.tags c on c.id = jt.tag_id and c.type = 'community' and c.name = 'Carlebach'
join public.tags g on g.type = 'genre' and g.name = 'Contemporary Jewish'
on conflict do nothing;

delete from public.tags where type = 'community' and name = 'Carlebach';
