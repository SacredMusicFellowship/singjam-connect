-- Migration 319: the song-circle core (ENG-257).
--
-- A first, real slice of the ~250-song "two or more independent lists" batch
-- from the catalogue-expansion plan (ENG-248): songs that Rise Up Singing /
-- Rise Again, the Rolling Stone 500, JazzStandards.com, the Motown / Classic
-- R&B lists, Rolling Stone's country list or Scout Songs agree on. Holiday and
-- show songs are excluded even where they'd otherwise qualify. Two titles that
-- matched by string only ("In the Still of the Night", "Cry Me a River" against
-- Justin Timberlake's unrelated song of the same name) were dropped as false
-- matches — see the PR description.
--
-- Credits were checked against two independent, non-lyric-site sources each
-- (mainly Wikipedia, cross-checked against the riseupsinging.org index for any
-- Rise Up Singing / Rise Again page). Every song gets a year for its best-known
-- recording, notes, genre/language/culture tags and its collection entries.
--
-- Production only: the guard skips databases without the Beatles' artist row
-- (same anchor as migration 303 — it predates the migration history, so it
-- never exists in a freshly migrated database, only in real production).

do $$
declare
  beatles constant uuid := 'a76c8021-e38a-4f9d-a981-e54ae20e1d30';
begin
  if not exists (select 1 from public.artists where id = beatles) then return; end if;

  insert into public.people (name, person_type)
  select v.name, 'person' from (values
    ('Al Cleveland'),
    ('Al Dubin'),
    ('Barrett Strong'),
    ('Bernice Williams'),
    ('Berry Gordy'),
    ('Bertolt Brecht'),
    ('Bill Monroe'),
    ('Brian Holland'),
    ('Consuelo Velázquez'),
    ('Earl Edwards'),
    ('Eddie Holland'),
    ('Ellie Greenwich'),
    ('Gene Autry'),
    ('Gene Chandler'),
    ('Harry Warren'),
    ('Irving Berlin'),
    ('Jeff Barry'),
    ('Kris Kristofferson'),
    ('Kurt Weill'),
    ('Lamont Dozier'),
    ('Mack Gordon'),
    ('Marc Blitzstein'),
    ('Norman Whitfield'),
    ('Otis Blackwell'),
    ('Phil Spector'),
    ('Ray Whitley'),
    ('Roger Miller'),
    ('Smokey Robinson'),
    ('Stan Jones'),
    ('Stevie Wonder'),
    ('Sting'),
    ('Sunny Skylar')
  ) v(name)
  where not exists (select 1 from public.people p where p.name = v.name);

  insert into public.artists (name)
  select v.name from (values
    ('Bill Monroe'),
    ('Bobby Darin'),
    ('Ella Fitzgerald'),
    ('Elvis Presley'),
    ('Etta James'),
    ('Gene Autry'),
    ('Gene Chandler'),
    ('Glenn Miller and His Orchestra'),
    ('Jimmy Dorsey and His Orchestra'),
    ('Kris Kristofferson'),
    ('Louis Armstrong'),
    ('Martha and the Vandellas'),
    ('Roger Miller'),
    ('Sammi Smith'),
    ('Smokey Robinson & the Miracles'),
    ('Stevie Wonder'),
    ('The Contours'),
    ('The Dixie Cups'),
    ('The Flamingos'),
    ('The Police'),
    ('The Temptations'),
    ('Vaughn Monroe and His Orchestra'),
    ('Willie Nelson')
  ) v(name)
  where not exists (select 1 from public.artists a where a.name = v.name);

  -- Rise Up Singing / Rise Again: created here only if the parallel RUS/RA
  -- backfill (migration 318) hasn't landed yet. Matched by name so whichever
  -- migration runs first in a given database creates the row, the other no-ops.
  insert into public.collections (id, name, kind, publisher, year)
  select 'aca7c3d3-72bd-49ad-a650-a2e96905f25d'::uuid, 'Rise Up Singing', 'songbook', 'Sing Out Publications', 1988
  where not exists (select 1 from public.collections c where c.name = 'Rise Up Singing');

  insert into public.collections (id, name, kind, publisher, year)
  select '738035a3-35ad-4358-bc3e-3db8de8b8dc2'::uuid, 'Rise Again', 'songbook', 'Sing Out Publications', 2015
  where not exists (select 1 from public.collections c where c.name = 'Rise Again');

  insert into public.collections (id, name, kind, publisher, year, notes) values
    ('04f10e10-ad4d-4b34-a43d-de66204addc3'::uuid, 'Rolling Stone''s 500 Greatest Songs of All Time', 'standard_list', 'Rolling Stone', 2024, 'Consolidated ranking; the 2024 edition''s rank is used where a song appears on more than one edition.'),
    ('bce652d8-8f77-4292-a31d-20db9481bad0'::uuid, 'JazzStandards.com Top 1000', 'standard_list', 'JazzStandards.com', null, null),
    ('6df13248-5de2-49b7-9af0-76426b2d1138'::uuid, 'Motown (Best Songs)', 'standard_list', 'Digital Dream Door', null, null),
    ('c20df146-2195-4b92-a2a6-9e66af48015a'::uuid, 'Classic R&B (Best Songs)', 'standard_list', 'Digital Dream Door', null, null),
    ('f752cfc3-8f5b-47d3-bdca-11aa56a503f4'::uuid, 'Rolling Stone''s Best Country Songs', 'standard_list', 'Rolling Stone', null, null),
    ('7dbd7172-4af6-48f2-828d-95c535ecdc24'::uuid, 'Scout Songs', 'standard_list', 'ScoutSongs.com', null, null)
  on conflict (id) do nothing;

  insert into public.songs (id, title, display_artist, notes) values
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'Mack the Knife', 'Louis Armstrong, Bobby Darin', 'Originally “Die Moritat von Mackie Messer” from Brecht and Weill''s 1928 “Die Dreigroschenoper” (The Threepenny Opera); Marc Blitzstein''s 1954 English translation set up Bobby Darin''s chart-topping 1959 version.'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'At Last', 'Glenn Miller and His Orchestra, Etta James', 'Written by Harry Warren and Mack Gordon for the 1942 film “Orchestra Wives”; Etta James''s 1960 version, the title track of her debut album “At Last!”, became the song''s signature recording.'),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'I Only Have Eyes for You', 'The Flamingos', 'Harry Warren and Al Dubin wrote it for the 1934 film “Dames”; The Flamingos'' hypnotic 1959 doo-wop version is the recording most people know today.'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'Bésame Mucho', 'Jimmy Dorsey and His Orchestra', 'Mexican songwriter Consuelo Velázquez wrote this bolero in 1932, publishing it in the early 1940s; Jimmy Dorsey''s 1944 orchestral recording, with Bob Eberly and Kitty Kallen on vocals, topped the US charts and made it an American standard too.'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'Blue Skies', 'Ella Fitzgerald, Willie Nelson', 'Irving Berlin wrote this as a last-minute addition to the 1926 Rodgers and Hart musical “Betsy”; it later gave its name to the 1927 film “The Jazz Singer” and the 1946 Bing Crosby and Fred Astaire film “Blue Skies”.'),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'Do You Love Me?', 'The Contours', 'Motown founder Berry Gordy wrote and produced this for The Contours; its 1962 run was given a second life after it anchored a dance scene in the 1987 film “Dirty Dancing”.'),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'I Can''t Get Next to You', 'The Temptations', 'Written and produced by Norman Whitfield with lyricist Barrett Strong, this topped both the pop and R&B charts for The Temptations in 1969.'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'Jimmy Mack', 'Martha and the Vandellas', 'Motown''s Holland-Dozier-Holland team wrote this for Martha and the Vandellas, whose 1967 recording reached No. 1 on the R&B chart and No. 10 on the Hot 100.'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'I Second That Emotion', 'Smokey Robinson & the Miracles', 'Smokey Robinson and Al Cleveland wrote this for Smokey Robinson & the Miracles, a Top 5 pop hit and R&B No. 1 in 1967.'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'Living for the City', 'Stevie Wonder', 'Stevie Wonder wrote, arranged and produced this 1973 single from his album “Innervisions”, reaching No. 1 on the R&B chart.'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Duke of Earl', 'Gene Chandler', 'Gene Chandler wrote this with Bernice Williams and Earl Edwards, reaching No. 1 on both the pop and R&B charts in early 1962.'),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'Every Breath You Take', 'The Police', 'Sting wrote this for The Police''s final studio album, “Synchronicity” (1983); it spent eight weeks at No. 1 on the Billboard Hot 100, the band''s only chart-topper there.'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'Don''t Be Cruel', 'Elvis Presley', 'Otis Blackwell wrote this in 1956; Elvis Presley received a co-writing credit as part of his standard publishing deal, a common practice of the era. It topped the pop, country and R&B charts as the double-sided single with “Hound Dog”.'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Chapel of Love', 'The Dixie Cups', 'Written by Jeff Barry, Ellie Greenwich and Phil Spector, The Dixie Cups'' 1964 recording topped the Billboard Hot 100 for three weeks and sold over a million copies.'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'Blue Moon of Kentucky', 'Bill Monroe, Elvis Presley', 'Bill Monroe wrote and recorded this bluegrass waltz in the mid-1940s; Elvis Presley''s 1954 Sun Records version, the B-side of “That''s All Right”, became an early rockabilly landmark.'),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'Ghost Riders in the Sky', 'Vaughn Monroe and His Orchestra', 'Stan Jones wrote this cowboy ballad in 1948; Vaughn Monroe''s 1949 orchestral recording was Billboard''s No. 1 song of the year.'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'Back in the Saddle Again', 'Gene Autry', 'Co-written by Gene Autry and Ray Whitley, who first wrote it for the 1938 film “Border G-Man”; Autry''s 1939 recording became his theme song for the “Gene Autry''s Melody Ranch” radio show.'),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'Help Me Make It Through the Night', 'Kris Kristofferson, Sammi Smith', 'Kris Kristofferson wrote this; Sammi Smith''s 1970 version topped the country chart for three weeks and won a Grammy for Best Female Country Vocal Performance.'),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'King of the Road', 'Roger Miller', 'Roger Miller wrote this after seeing a “Trailers for Sale or Rent” sign in Chicago; his 1965 recording topped the country and adult contemporary charts and reached No. 4 on the Hot 100.')
  on conflict (id) do nothing;

  insert into public.song_composers (song_id, person_id)
  select v.song_id::uuid, p.id from (values
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'Kurt Weill'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'Harry Warren'),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'Harry Warren'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'Consuelo Velázquez'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'Irving Berlin'),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'Berry Gordy'),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'Norman Whitfield'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'Brian Holland'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'Lamont Dozier'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'Smokey Robinson'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'Al Cleveland'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'Stevie Wonder'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Gene Chandler'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Bernice Williams'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Earl Edwards'),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'Sting'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'Otis Blackwell'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Jeff Barry'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Ellie Greenwich'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Phil Spector'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'Bill Monroe'),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'Stan Jones'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'Gene Autry'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'Ray Whitley'),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'Kris Kristofferson'),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'Roger Miller')
  ) v(song_id, name)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  on conflict do nothing;

  insert into public.song_lyricists (song_id, person_id)
  select v.song_id::uuid, p.id from (values
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'Bertolt Brecht'),
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'Marc Blitzstein'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'Mack Gordon'),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'Al Dubin'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'Consuelo Velázquez'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'Sunny Skylar'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'Irving Berlin'),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'Berry Gordy'),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'Barrett Strong'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'Eddie Holland'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'Smokey Robinson'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'Al Cleveland'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'Stevie Wonder'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Gene Chandler'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Bernice Williams'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Earl Edwards'),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'Sting'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'Otis Blackwell'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Jeff Barry'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Ellie Greenwich'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'Phil Spector'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'Bill Monroe'),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'Stan Jones'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'Gene Autry'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'Ray Whitley'),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'Kris Kristofferson'),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'Roger Miller')
  ) v(song_id, name)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  on conflict do nothing;

  insert into public.song_recording_artists (song_id, artist_id, year, position)
  select v.song_id::uuid, a.id, v.year, v.position from (values
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'Louis Armstrong', 1955, 0),
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'Bobby Darin', 1959, 1),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'Glenn Miller and His Orchestra', 1942, 0),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'Etta James', 1960, 1),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'The Flamingos', 1959, 0),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'Jimmy Dorsey and His Orchestra', 1944, 0),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'Ella Fitzgerald', 1958, 0),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'Willie Nelson', 1978, 1),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'The Contours', 1962, 0),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'The Temptations', 1969, 0),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'Martha and the Vandellas', 1967, 0),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'Smokey Robinson & the Miracles', 1967, 0),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'Stevie Wonder', 1973, 0),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'Gene Chandler', 1962, 0),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'The Police', 1983, 0),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'Elvis Presley', 1956, 0),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'The Dixie Cups', 1964, 0),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'Bill Monroe', 1947, 0),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'Elvis Presley', 1954, 1),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'Vaughn Monroe and His Orchestra', 1949, 0),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'Gene Autry', 1939, 0),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'Kris Kristofferson', 1970, 0),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'Sammi Smith', 1970, 1),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'Roger Miller', 1965, 0)
  ) v(song_id, artist, year, position)
  join lateral (select id from public.artists where name = v.artist order by created_at limit 1) a on true
  on conflict do nothing;

  insert into public.song_tags (song_id, tag_id, context)
  select v.song_id::uuid, t.id, 'general' from (values
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'language', 'English'),
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'culture', 'German'),
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'culture', 'American'),
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'genre', 'Jazz'),
    ('834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', 'genre', 'Pop'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'language', 'English'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'culture', 'American'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'genre', 'Jazz'),
    ('749259d9-ab1e-4890-8ed1-ce0e5515447e', 'genre', 'R&B'),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'language', 'English'),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'culture', 'American'),
    ('c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', 'genre', 'Doo-Wop'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'language', 'Spanish'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'language', 'English'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'culture', 'Mexican'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'genre', 'Latin'),
    ('efb202e3-f3a1-4985-9483-5c9e7d4d71f9', 'genre', 'Jazz'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'language', 'English'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'culture', 'American'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'genre', 'Jazz'),
    ('0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', 'genre', 'Broadway & Musical Theatre'),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'language', 'English'),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'culture', 'African American'),
    ('705d0ae5-974f-49af-95c7-19cdf5057785', 'genre', 'Motown'),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'language', 'English'),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'culture', 'African American'),
    ('4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', 'genre', 'Motown'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'language', 'English'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'culture', 'African American'),
    ('90902a07-d46b-4a47-846d-4aa4a6354ac2', 'genre', 'Motown'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'language', 'English'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'culture', 'African American'),
    ('83d5223f-4b67-4afc-b0ef-36e532e1c6f9', 'genre', 'Motown'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'language', 'English'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'culture', 'African American'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'genre', 'Motown'),
    ('86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', 'genre', 'Funk'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'language', 'English'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'culture', 'African American'),
    ('49912e3d-6169-4e11-a034-3f52182a710e', 'genre', 'R&B'),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'language', 'English'),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'culture', 'English'),
    ('6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', 'genre', 'New Wave'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'language', 'English'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'culture', 'American'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'genre', 'Rockabilly'),
    ('d613b5aa-35b6-41c1-85e4-26a4a84ef90c', 'genre', 'R&B'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'language', 'English'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'culture', 'African American'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'genre', 'Pop'),
    ('74351cbe-ba9e-4116-9782-56df59146956', 'genre', 'R&B'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'language', 'English'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'culture', 'American'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'genre', 'Bluegrass'),
    ('4ceed178-582f-4f17-8389-2d2628626843', 'genre', 'Rockabilly'),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'language', 'English'),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'culture', 'American'),
    ('c88d5143-f63c-4ae1-a13a-d3ead6fade50', 'genre', 'Cowboy & Western'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'language', 'English'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'culture', 'American'),
    ('0ef86009-ab48-4d20-8361-37aede7e082a', 'genre', 'Cowboy & Western'),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'language', 'English'),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'culture', 'American'),
    ('7e35965b-ad1c-4208-9016-0f477027ae84', 'genre', 'Country'),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'language', 'English'),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'culture', 'American'),
    ('c7e4895f-2c13-4052-811b-869f3a7a0ef7', 'genre', 'Country')
  ) v(song_id, type, name)
  join public.tags t on t.type = v.type and t.name = v.name
  on conflict do nothing;

  -- Rise Up Singing / Rise Again entries: resolved by collection name, since the
  -- collection row itself may have been created by migration 318 with a different id.
  insert into public.collection_entries (id, collection_id, song_id, page, number)
  select v.id::uuid, c.id, v.song_id::uuid, v.page, v.number from (values
    ('7e464ce3-28bc-4346-b16c-8da1c1a6c348', 'Rise Again', 'efb202e3-f3a1-4985-9483-5c9e7d4d71f9', '148', null),
    ('7cd19c02-1b87-484f-8dc0-aa0547d6661a', 'Rise Again', '0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', '192', null),
    ('a1899e99-2ae4-4a47-b684-93c3fa94526f', 'Rise Again', '49912e3d-6169-4e11-a034-3f52182a710e', '232', null),
    ('1f73fb4a-57b0-4871-84e3-461d78327ff2', 'Rise Again', '6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', '16', null),
    ('437fa585-21f4-499c-a9ca-0e50c26eda7a', 'Rise Again', 'd613b5aa-35b6-41c1-85e4-26a4a84ef90c', '232', null),
    ('0cd2accd-51c0-4f55-82d3-710b4f1b4612', 'Rise Again', '74351cbe-ba9e-4116-9782-56df59146956', '173', null),
    ('dd5b90f7-38a0-452f-a3ea-f006681223e0', 'Rise Again', '4ceed178-582f-4f17-8389-2d2628626843', '185', null),
    ('97ec695f-49aa-43ce-99db-550347eb9dbb', 'Rise Again', 'c88d5143-f63c-4ae1-a13a-d3ead6fade50', '70', null),
    ('fb5dfaef-2bf7-4bf0-8e43-be61225562ea', 'Rise Again', '0ef86009-ab48-4d20-8361-37aede7e082a', '69', null),
    ('e3268b57-7630-4f62-947c-fe42ab2907e6', 'Rise Again', '7e35965b-ad1c-4208-9016-0f477027ae84', '22', null),
    ('09c7cd93-4611-44de-b847-b7a1955c8c35', 'Rise Up Singing', 'c7e4895f-2c13-4052-811b-869f3a7a0ef7', '184', null)
  ) v(id, colname, song_id, page, number)
  join lateral (select id from public.collections where name = v.colname order by created_at limit 1) c on true
  on conflict (id) do nothing;

  insert into public.collection_entries (id, collection_id, song_id, page, number)
  select v.id::uuid, v.collection_id::uuid, v.song_id::uuid, v.page, v.number from (values
    ('959b1dbe-26d8-4537-8449-6c4fab9969f7', 'bce652d8-8f77-4292-a31d-20db9481bad0', '834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', null, '110'),
    ('a626d4ab-238c-4ddc-a66e-36b4b7fa8444', '04f10e10-ad4d-4b34-a43d-de66204addc3', '834f5b0e-47b1-4c2a-a8d5-5e63bb827f91', null, '255'),
    ('0b854559-892d-45b5-b103-82af87f053a5', 'bce652d8-8f77-4292-a31d-20db9481bad0', '749259d9-ab1e-4890-8ed1-ce0e5515447e', null, '869'),
    ('e4d6aa54-0187-4294-b0f0-921f25947862', '04f10e10-ad4d-4b34-a43d-de66204addc3', '749259d9-ab1e-4890-8ed1-ce0e5515447e', null, '115'),
    ('af1f2553-687e-42c7-8669-cfed6cfbd2cd', 'bce652d8-8f77-4292-a31d-20db9481bad0', 'c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', null, '191'),
    ('b8fcb90a-148d-4838-897c-7b409a86767f', '04f10e10-ad4d-4b34-a43d-de66204addc3', 'c54f9aa9-07b4-43fe-a561-b56f1eeb4a9c', null, '175'),
    ('869df144-6d6e-4064-ae81-46faa075c292', 'bce652d8-8f77-4292-a31d-20db9481bad0', 'efb202e3-f3a1-4985-9483-5c9e7d4d71f9', null, '294'),
    ('74e74813-7d2b-45b9-8926-108093be587d', 'bce652d8-8f77-4292-a31d-20db9481bad0', '0eb23376-6a95-47d4-9ec1-7cc34b56a0a6', null, '129'),
    ('0d78dfeb-1f57-4e8f-bcb7-3b917d8c849b', '6df13248-5de2-49b7-9af0-76426b2d1138', '705d0ae5-974f-49af-95c7-19cdf5057785', null, null),
    ('b22b8e42-29f3-464b-b509-46d07a5ade35', 'c20df146-2195-4b92-a2a6-9e66af48015a', '705d0ae5-974f-49af-95c7-19cdf5057785', null, null),
    ('2b1bcb40-4113-4c1e-865f-a1a9b638131a', '6df13248-5de2-49b7-9af0-76426b2d1138', '4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', null, null),
    ('17ebfa22-ebdb-420f-bb76-ed49f99f85f5', 'c20df146-2195-4b92-a2a6-9e66af48015a', '4a7fa53c-2000-4e9c-9b1a-9fe162a7b5ff', null, null),
    ('926e4213-b37f-4cec-bd58-a718ab4f1336', '6df13248-5de2-49b7-9af0-76426b2d1138', '90902a07-d46b-4a47-846d-4aa4a6354ac2', null, null),
    ('4c5254d6-967a-4ac9-8fd3-9349c3674072', 'c20df146-2195-4b92-a2a6-9e66af48015a', '90902a07-d46b-4a47-846d-4aa4a6354ac2', null, null),
    ('cda8ef68-a1dd-4093-af64-916b44275520', '6df13248-5de2-49b7-9af0-76426b2d1138', '83d5223f-4b67-4afc-b0ef-36e532e1c6f9', null, null),
    ('3d4a1c63-1e8d-4177-97b8-03cf462aa22a', '6df13248-5de2-49b7-9af0-76426b2d1138', '86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', null, null),
    ('344cb0e5-6683-42e3-82d4-6dd1aea19c94', '04f10e10-ad4d-4b34-a43d-de66204addc3', '86768a7c-4cc5-48e2-9e87-0f8dc46b31b2', null, '105'),
    ('9bde1fd4-9cd0-473a-8f95-0018d61c542c', 'c20df146-2195-4b92-a2a6-9e66af48015a', '49912e3d-6169-4e11-a034-3f52182a710e', null, null),
    ('9835c18b-260c-4919-9a50-eb62b451ee13', '04f10e10-ad4d-4b34-a43d-de66204addc3', '6c81d5a9-32cd-44d1-ab2a-6b51f99ba8bc', null, '305'),
    ('66ecea52-7f90-45ab-a193-28534415a224', '04f10e10-ad4d-4b34-a43d-de66204addc3', 'd613b5aa-35b6-41c1-85e4-26a4a84ef90c', null, '200'),
    ('dada59ba-ea3d-480f-8c3b-ef73b62903b2', '04f10e10-ad4d-4b34-a43d-de66204addc3', '74351cbe-ba9e-4116-9782-56df59146956', null, '284'),
    ('7e8c5071-7e99-44f2-8925-219bda184136', 'f752cfc3-8f5b-47d3-bdca-11aa56a503f4', '4ceed178-582f-4f17-8389-2d2628626843', null, null),
    ('23eb1220-7831-412a-9693-92fcab5a051b', '7dbd7172-4af6-48f2-828d-95c535ecdc24', 'c88d5143-f63c-4ae1-a13a-d3ead6fade50', null, null),
    ('3b22fae1-e6f3-4d3e-86b9-97439aea0ffa', 'f752cfc3-8f5b-47d3-bdca-11aa56a503f4', '0ef86009-ab48-4d20-8361-37aede7e082a', null, null),
    ('205f87ac-1c0b-4ea1-ae1b-f5eaf44392de', '7dbd7172-4af6-48f2-828d-95c535ecdc24', '0ef86009-ab48-4d20-8361-37aede7e082a', null, null),
    ('59e9dac1-23b0-4638-854f-eaf8c517841a', 'f752cfc3-8f5b-47d3-bdca-11aa56a503f4', '7e35965b-ad1c-4208-9016-0f477027ae84', null, null),
    ('82c04bde-9aac-4820-88c6-bf2873546bbb', 'f752cfc3-8f5b-47d3-bdca-11aa56a503f4', 'c7e4895f-2c13-4052-811b-869f3a7a0ef7', null, null)
  ) v(id, collection_id, song_id, page, number)
  on conflict (id) do nothing;

end $$;

analyze public.people, public.artists, public.songs, public.song_composers,
  public.song_lyricists, public.song_recording_artists, public.song_tags,
  public.collections, public.collection_entries;
