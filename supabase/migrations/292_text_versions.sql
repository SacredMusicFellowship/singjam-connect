-- The words of a text, shown on its page and on the pages of the songs that set
-- it: the original, a transliteration and a translation. Only words that are
-- free to share are kept: each version says under what terms, and names its
-- source wherever the licence asks for credit.
create table if not exists public.text_versions (
  id          uuid primary key default gen_random_uuid(),
  text_id     uuid not null references public.texts(id) on delete cascade,
  kind        text not null check (kind in ('original', 'transliteration', 'translation')),
  -- ISO 639 code of the language it's in; a transliteration has the original's.
  language    text not null check (language ~ '^[a-z]{2,3}$'),
  body        text not null check (trim(body) <> ''),
  license     text not null check (license in ('public_domain', 'cc0', 'cc_by', 'cc_by_sa', 'singjam')),
  source      text,
  source_url  text check (source_url ~ '^https?://'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (text_id, kind, language),
  check (license not in ('cc_by', 'cc_by_sa') or trim(coalesce(source, '')) <> '')
);

alter table public.text_versions enable row level security;
drop policy if exists "text_versions are public" on public.text_versions;
create policy "text_versions are public" on public.text_versions for select using (true);
drop policy if exists "admin and song editor write text_versions" on public.text_versions;
create policy "admin and song editor write text_versions" on public.text_versions for all
  using (exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'song_editor')))
  with check (exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'song_editor')));

grant select on public.text_versions to anon;
grant select, insert, update, delete on public.text_versions to authenticated;
grant select, insert, update, delete on public.text_versions to service_role;

select public.block_connector_writes('public.text_versions');
