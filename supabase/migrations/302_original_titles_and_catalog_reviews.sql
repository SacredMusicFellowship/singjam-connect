-- A text's title in its own script ("שלום עליכם"), so a search in that script
-- finds the text and every song that sets it (search_songs and
-- search_browse_entities already match every text_titles row). One per text;
-- the text page shows it beside the title. Stored without vowel points, as
-- Sefaria titles them; search_normalize drops the points from a query anyway.
alter table public.text_titles drop constraint if exists text_titles_kind_check;
alter table public.text_titles
  add constraint text_titles_kind_check check (kind in ('original', 'alternate', 'transliteration', 'translation'));
create unique index if not exists text_titles_one_original on public.text_titles (text_id) where kind = 'original';

-- The Hebrew texts' titles, each checked against the opening of its Hebrew in
-- Sefaria or the text's own Hebrew words, and Hebrew Wikipedia for the two
-- that aren't liturgy (Senesh's poem, Am Yisrael Chai).
insert into public.text_titles (text_id, title, kind)
select tx.id, v.title, v.kind
from (values
  ('adon-olam', 'אדון עולם', 'original'),
  ('am-yisrael-chai', 'עם ישראל חי', 'original'),
  ('eli-eli', 'הליכה לקיסריה', 'original'),
  ('eli-eli', 'אלי, אלי', 'alternate'),
  ('esa-einai', 'אשא עיני', 'original'),
  ('etz-chayim-hi', 'עץ חיים היא', 'original'),
  ('hinei-ma-tov', 'הנה מה טוב', 'original'),
  ('lecha-dodi', 'לכה דודי', 'original'),
  ('ma-oz-tzur', 'מעוז צור', 'original'),
  ('modeh-ani', 'מודה אני', 'original'),
  ('oseh-shalom', 'עושה שלום', 'original'),
  ('shalom-aleichem', 'שלום עליכם', 'original'),
  ('shalom-rav', 'שלום רב', 'original'),
  ('tzur-mishelo', 'צור משלו', 'original'),
  ('yedid-nefesh', 'ידיד נפש', 'original')
) as v(slug, title, kind)
join public.texts tx on tx.slug = v.slug
on conflict do nothing;

-- "Suggest improvements" in the text, tune and prayer editors: the review runs
-- in the background function and is kept here for the editor to pick up, as
-- songs.enrichment_proposal is for songs. Read and written only by the server.
create table if not exists public.catalog_enrichment_proposals (
  kind       text not null check (kind in ('text', 'tune', 'prayer')),
  entity_id  uuid not null,
  proposal   jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (kind, entity_id)
);

alter table public.catalog_enrichment_proposals enable row level security;

grant select on public.catalog_enrichment_proposals to anon;
grant select, insert, update, delete on public.catalog_enrichment_proposals to authenticated;
grant select, insert, update, delete on public.catalog_enrichment_proposals to service_role;

select public.block_connector_writes('public.catalog_enrichment_proposals');

-- What those reviews cost goes beside the songs' runs, so the spend counter
-- and the outage alert count them too.
alter table public.song_enrichment_runs add column if not exists catalog_kind text check (catalog_kind in ('text', 'tune', 'prayer'));
alter table public.song_enrichment_runs add column if not exists catalog_id uuid;
