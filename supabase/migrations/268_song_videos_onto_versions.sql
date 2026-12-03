-- Every YouTube link belongs to a version. Moves songs' own videos
-- (songs.youtube_url) onto versions, from scripts/backfill-song-videos.ts.
-- The performer is the uploading channel's artist, or the one Ben named for an
-- unclear channel. Links are marked confirmed (youtube_ok) so the hourly YouTube
-- job keeps them. Does nothing where the songs don't exist (local and CI).

update public.song_recording_artists sra
set youtube_url = v.url, youtube_ok = true
from (values
  ('0be6f672-b9c1-4e14-865f-fcc7d04a14be', 'Bob Marley & The Wailers', 'https://www.youtube.com/watch?v=yv5xonFSC4c'),
  ('25574eec-21c6-4da3-aa7a-87315830572e', 'Tom Petty', 'https://www.youtube.com/watch?v=nvlTJrNJ5lA'),
  ('31f84124-c8db-4cc9-8067-f06bdc82c666', 'R.E.M.', 'https://www.youtube.com/watch?v=Z0GFRcFm-aY'),
  ('3b3b351d-b6b7-4a4e-b6e6-3e12c578ce70', 'Debbie Friedman', 'https://www.youtube.com/watch?v=oHPkBU-EIMc'),
  ('3cdb4734-f5cb-4b68-8019-85fb82bf0435', 'Carly Simon', 'https://www.youtube.com/watch?v=j13oJajXx0M'),
  ('5d0c0625-2b26-497f-abd8-f0db488602a7', 'Billy Joel', 'https://www.youtube.com/watch?v=HaA3YZ6QdJU'),
  ('6afcbb58-4845-4e48-bbc3-0bb62857320a', 'Weezer', 'https://www.youtube.com/watch?v=OoPHItnUFkw'),
  ('8934fcb7-efe7-4f64-96cc-c0d9205e01f2', 'Elizabeth Cotten', 'https://www.youtube.com/watch?v=R2DCWfBkMSI'),
  ('916343db-6289-46f8-82d1-530c21bb4b32', 'Debbie Friedman', 'https://www.youtube.com/watch?v=p8cuaaswIME'),
  ('c3d3e67b-82a8-472b-a348-8adca996c601', 'Marvin Gaye', 'https://www.youtube.com/watch?v=o5TmORitlKk')
) v(song_id, artist, url)
join public.artists a on a.name = v.artist
where sra.song_id = v.song_id::uuid and sra.artist_id = a.id and sra.youtube_url is null;

insert into public.artists (name)
select distinct v.artist from (values
  ('00b342f1-52b1-4a97-b666-73046f8a3d5a', 'The Choir of Westminster Abbey', 'https://www.youtube.com/watch?v=0gvCODgV1fc'),
  ('0a517c63-6bb7-49cd-a298-f3d91c788ab7', 'First-Plymouth Church, Lincoln, Nebraska', 'https://www.youtube.com/watch?v=8mT-rPPQpmA'),
  ('0c39ec18-d820-47a5-b27e-4961467b4e41', 'Shimon Yifrach', 'https://www.youtube.com/watch?v=woUbBu_Q1sg'),
  ('122074be-53e9-44c3-90a2-1b4e7499f472', 'Crosby, Stills, Nash & Young', 'https://www.youtube.com/watch?v=KAu1T6syiD4'),
  ('13263e60-208d-4e2d-bd6a-f1d8860248cf', 'Fatih Koca', 'https://www.youtube.com/watch?v=01lEiU3LtHw'),
  ('177b546c-8659-4681-a87f-41dde48d59ce', 'Sunday 7pm Choir', 'https://www.youtube.com/watch?v=LzsVkJciwfw'),
  ('1a9170af-a0d3-420e-bb49-ee62645df334', 'Avraham Fried', 'https://www.youtube.com/watch?v=f8lMKpTxV7E'),
  ('2863dbbf-c27c-408f-af26-e3e572c78d7d', 'Fatih Koca', 'https://www.youtube.com/watch?v=aXaTuKLZn6Y'),
  ('2eabcf76-6274-4a36-ada7-7b5e6899cd8d', 'Muzaffer Ozak', 'https://www.youtube.com/watch?v=2DLvUNa3W2A'),
  ('331e8247-4a1d-4657-84bf-992959ade0de', 'İstanbul Meydan Meşkleri Topluluğu', 'https://www.youtube.com/watch?v=Xz0DenQIjR0'),
  ('380fde87-b8b1-4f73-8d4c-77e821b241ad', 'The Choir of York Minster', 'https://www.youtube.com/watch?v=cX4LUpOMUBs'),
  ('3ced0d0e-78db-42b0-9c1e-083a25a9a8d2', 'Hila Ben David', 'https://www.youtube.com/watch?v=Bl8M--VqjW0'),
  ('42badd28-3cf0-405a-b70f-82c4ad990811', 'Muzaffer Ozak', 'https://www.youtube.com/watch?v=jEZOhr_DjAc'),
  ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'Uzi Hitman', 'https://www.youtube.com/watch?v=IKIKTMRzkBA'),
  ('4b78a9ba-c53f-4fcd-9996-1d7caba04775', 'Craig Taubman', 'https://www.youtube.com/watch?v=aevi1t7mVNc'),
  ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'Debbie Friedman', 'https://www.youtube.com/watch?v=JIk1qdqDdjo'),
  ('654cacde-c8c6-4b3e-a3ba-fb06bd0684a1', 'Saint Mark''s Church, Philadelphia', 'https://www.youtube.com/watch?v=fyXM83T9u54'),
  ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'Rachel Brook & Azi Schwartz', 'https://www.youtube.com/watch?v=qmDYpf46Kyw'),
  ('74cd007c-ce4e-45e6-b643-cf0d74013799', 'Aşk Yolcuları', 'https://www.youtube.com/watch?v=LkFzZGPEI0E'),
  ('764077d4-22be-4b81-ae9f-f05e810b6543', 'The Choir of Trinity College Cambridge', 'https://www.youtube.com/watch?v=TrTZklB-JVk'),
  ('846d441b-9513-4de5-ad1e-8e9de73ca0d7', 'Muzaffer Ozak', 'https://www.youtube.com/watch?v=U4W-0h_0B-8'),
  ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'M. Jacobson', 'https://www.youtube.com/watch?v=Xe3ZHgz64Zc'),
  ('93c2c393-ac5b-4e59-8486-2e46b3c10c8f', 'Trinity Church Wall Street', 'https://www.youtube.com/watch?v=jPdVaL6wh-U'),
  ('994e5c82-2783-4919-b902-3d5dac9898b8', 'HaZamir Chamber Choir', 'https://www.youtube.com/watch?v=LbLicNwu0Ns'),
  ('9ba977a4-7ace-460c-9979-6eaa515fc4a1', 'Kermit the Frog', 'https://www.youtube.com/watch?v=awhyiBv-oQc'),
  ('a1112bf1-0724-4565-bb68-ecbcd52dd4a2', 'Choir of All Saints, Margaret Street, London', 'https://www.youtube.com/watch?v=iI8-tExjktI'),
  ('ad469569-5800-4756-85da-af527d28f6d3', 'Avraham Fried', 'https://www.youtube.com/watch?v=vbqDy_ZXitY'),
  ('b2e19d23-1f26-4b8e-af86-cbb1e46a1468', 'Shlomo Carlebach', 'https://www.youtube.com/watch?v=wkLJgK0HfqI'),
  ('bf23e218-d88a-40b7-ba6a-912bffb3b28f', 'Ubeydullah Sezikli', 'https://www.youtube.com/watch?v=fnC9R-Tpl-w'),
  ('ce3a0551-d026-40dc-9e76-be56f088d629', 'Shlomo Carlebach', 'https://www.youtube.com/watch?v=9uk2GLTZyg0'),
  ('d691fd1f-bb2f-44d2-93e2-078817c74394', 'İstanbul Meydan Meşkleri Topluluğu', 'https://www.youtube.com/watch?v=7CZPGC9YApA'),
  ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'Yigal Bashan', 'https://www.youtube.com/watch?v=MW5WtyAotrE'),
  ('e23bc63d-f142-40c6-b5be-7f4d9d980d76', 'Israeli Ladino Orchestra', 'https://www.youtube.com/watch?v=u5vWt-b6La4'),
  ('ec8d6235-b8c3-467f-8bc8-c5ff3ef456e6', 'Nezih Uzel', 'https://www.youtube.com/watch?v=AjZtUOZiSpU')
) v(song_id, artist, url)
where exists (select 1 from public.songs s where s.id = v.song_id::uuid)
on conflict (name) do nothing;

insert into public.song_recording_artists (song_id, artist_id, position, youtube_url, youtube_ok)
select s.id, a.id,
  coalesce((select max(position) from public.song_recording_artists x where x.song_id = s.id), 0) + 1,
  v.url, true
from (values
  ('00b342f1-52b1-4a97-b666-73046f8a3d5a', 'The Choir of Westminster Abbey', 'https://www.youtube.com/watch?v=0gvCODgV1fc'),
  ('0a517c63-6bb7-49cd-a298-f3d91c788ab7', 'First-Plymouth Church, Lincoln, Nebraska', 'https://www.youtube.com/watch?v=8mT-rPPQpmA'),
  ('0c39ec18-d820-47a5-b27e-4961467b4e41', 'Shimon Yifrach', 'https://www.youtube.com/watch?v=woUbBu_Q1sg'),
  ('122074be-53e9-44c3-90a2-1b4e7499f472', 'Crosby, Stills, Nash & Young', 'https://www.youtube.com/watch?v=KAu1T6syiD4'),
  ('13263e60-208d-4e2d-bd6a-f1d8860248cf', 'Fatih Koca', 'https://www.youtube.com/watch?v=01lEiU3LtHw'),
  ('177b546c-8659-4681-a87f-41dde48d59ce', 'Sunday 7pm Choir', 'https://www.youtube.com/watch?v=LzsVkJciwfw'),
  ('1a9170af-a0d3-420e-bb49-ee62645df334', 'Avraham Fried', 'https://www.youtube.com/watch?v=f8lMKpTxV7E'),
  ('2863dbbf-c27c-408f-af26-e3e572c78d7d', 'Fatih Koca', 'https://www.youtube.com/watch?v=aXaTuKLZn6Y'),
  ('2eabcf76-6274-4a36-ada7-7b5e6899cd8d', 'Muzaffer Ozak', 'https://www.youtube.com/watch?v=2DLvUNa3W2A'),
  ('331e8247-4a1d-4657-84bf-992959ade0de', 'İstanbul Meydan Meşkleri Topluluğu', 'https://www.youtube.com/watch?v=Xz0DenQIjR0'),
  ('380fde87-b8b1-4f73-8d4c-77e821b241ad', 'The Choir of York Minster', 'https://www.youtube.com/watch?v=cX4LUpOMUBs'),
  ('3ced0d0e-78db-42b0-9c1e-083a25a9a8d2', 'Hila Ben David', 'https://www.youtube.com/watch?v=Bl8M--VqjW0'),
  ('42badd28-3cf0-405a-b70f-82c4ad990811', 'Muzaffer Ozak', 'https://www.youtube.com/watch?v=jEZOhr_DjAc'),
  ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'Uzi Hitman', 'https://www.youtube.com/watch?v=IKIKTMRzkBA'),
  ('4b78a9ba-c53f-4fcd-9996-1d7caba04775', 'Craig Taubman', 'https://www.youtube.com/watch?v=aevi1t7mVNc'),
  ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'Debbie Friedman', 'https://www.youtube.com/watch?v=JIk1qdqDdjo'),
  ('654cacde-c8c6-4b3e-a3ba-fb06bd0684a1', 'Saint Mark''s Church, Philadelphia', 'https://www.youtube.com/watch?v=fyXM83T9u54'),
  ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'Rachel Brook & Azi Schwartz', 'https://www.youtube.com/watch?v=qmDYpf46Kyw'),
  ('74cd007c-ce4e-45e6-b643-cf0d74013799', 'Aşk Yolcuları', 'https://www.youtube.com/watch?v=LkFzZGPEI0E'),
  ('764077d4-22be-4b81-ae9f-f05e810b6543', 'The Choir of Trinity College Cambridge', 'https://www.youtube.com/watch?v=TrTZklB-JVk'),
  ('846d441b-9513-4de5-ad1e-8e9de73ca0d7', 'Muzaffer Ozak', 'https://www.youtube.com/watch?v=U4W-0h_0B-8'),
  ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'M. Jacobson', 'https://www.youtube.com/watch?v=Xe3ZHgz64Zc'),
  ('93c2c393-ac5b-4e59-8486-2e46b3c10c8f', 'Trinity Church Wall Street', 'https://www.youtube.com/watch?v=jPdVaL6wh-U'),
  ('994e5c82-2783-4919-b902-3d5dac9898b8', 'HaZamir Chamber Choir', 'https://www.youtube.com/watch?v=LbLicNwu0Ns'),
  ('9ba977a4-7ace-460c-9979-6eaa515fc4a1', 'Kermit the Frog', 'https://www.youtube.com/watch?v=awhyiBv-oQc'),
  ('a1112bf1-0724-4565-bb68-ecbcd52dd4a2', 'Choir of All Saints, Margaret Street, London', 'https://www.youtube.com/watch?v=iI8-tExjktI'),
  ('ad469569-5800-4756-85da-af527d28f6d3', 'Avraham Fried', 'https://www.youtube.com/watch?v=vbqDy_ZXitY'),
  ('b2e19d23-1f26-4b8e-af86-cbb1e46a1468', 'Shlomo Carlebach', 'https://www.youtube.com/watch?v=wkLJgK0HfqI'),
  ('bf23e218-d88a-40b7-ba6a-912bffb3b28f', 'Ubeydullah Sezikli', 'https://www.youtube.com/watch?v=fnC9R-Tpl-w'),
  ('ce3a0551-d026-40dc-9e76-be56f088d629', 'Shlomo Carlebach', 'https://www.youtube.com/watch?v=9uk2GLTZyg0'),
  ('d691fd1f-bb2f-44d2-93e2-078817c74394', 'İstanbul Meydan Meşkleri Topluluğu', 'https://www.youtube.com/watch?v=7CZPGC9YApA'),
  ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'Yigal Bashan', 'https://www.youtube.com/watch?v=MW5WtyAotrE'),
  ('e23bc63d-f142-40c6-b5be-7f4d9d980d76', 'Israeli Ladino Orchestra', 'https://www.youtube.com/watch?v=u5vWt-b6La4'),
  ('ec8d6235-b8c3-467f-8bc8-c5ff3ef456e6', 'Nezih Uzel', 'https://www.youtube.com/watch?v=AjZtUOZiSpU')
) v(song_id, artist, url)
join public.songs s on s.id = v.song_id::uuid
join public.artists a on a.name = v.artist
on conflict (song_id, artist_id) do nothing;
