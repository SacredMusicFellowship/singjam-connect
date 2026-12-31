-- Migration 317: Israeli, holiday, peace and community songs from Shireinu (ENG-240, fourth of
-- four Shireinu batches; ENG-242).
--
-- A first, honestly partial pass at the non-liturgical settings Shireinu (Transcontinental
-- Music, 2002) and Shireinu Volume II (2025) print for Israeli songs, rounds and songs for
-- multiple voices, community gathering, Jewish holidays, peace, the Holocaust and hope. Unlike
-- PR1/2/3, these are mostly original songs with copyrighted lyrics, so almost none get a shared
-- `texts` row: each card stands on its own, credited to its composer (or its tradition) as
-- Shireinu itself prints it, which Ben has approved as a sufficient source for the credit alone;
-- years and first recordings are still independently sourced and left out where no second source
-- was found. Three Jewish cards already in the catalogue get a composer subtitle in place of a
-- blank or performer credit, the same fix PR1 made for Shabbat evening cards. A few more existing
-- cards (two public-domain spirituals, several prayers and rounds already covered by PR1/PR2,
-- and camp or concert songs already catalogued under other composers) are only linked into the
-- songbooks, with nothing about them changed.
--
-- Shireinu's own online "Category Index" is a JavaScript-rendered report this environment could
-- not read, and the combined volume PDFs are too large for this environment's PDF reader, so this
-- migration was built song by song from the two volumes' individual chart PDFs and each song's own
-- printed credit, not from the official category counts in the ENG-242 task brief. It adds 43 new
-- songs (please see the PR description for the full list) rather than the ~170 the brief estimated;
-- several more candidates are flagged in the PR for Ben to confirm before ENG-240 is considered
-- fully covered.
--
-- Data only. Production only: the guard skips databases without the Turning of the World card.
-- NOT applied to production as part of this PR — see the PR description.

do $$
begin
  if not exists (select 1 from public.songs where id = '142a2470-5737-42a3-a977-0c6c54a9ba89') then return; end if;

  insert into public.people (name, person_type)
  select v.name, 'person' from (values
    ('Naomi Shemer'),
    ('Avi Toledano'),
    ('Corinne Allal'),
    ('Lawrence Avery'),
    ('Hannah Senesh'),
    ('Daniil Pokrass'),
    ('Dmitri Pokrass'),
    ('Hirsh Glik'),
    ('Avrom Goldfadn'),
    ('Moshe Wilensky'),
    ('Chayim Chefer'),
    ('Naphtali Imber'),
    ('Eli Rubinstein'),
    ('Amos Etinger'),
    ('Julius Grossman'),
    ('Datiyah Ben-Dor'),
    ('Eli Gamliel'),
    ('Israel Fuchs'),
    ('Richard Berry'),
    ('Yair Rosenblum'),
    ('Ya''akov Rotblitt'),
    ('Pavel Friedman'),
    ('Nachum Frankel'),
    ('Arie Levanson'),
    ('Oded Avishar'),
    ('Joel Sussman'),
    ('Sholom Secunda'),
    ('Aaron Zeitlin'),
    ('Teddi Schwartz'),
    ('Arthur Kevess'),
    ('Ruth Pelham'),
    ('Rabbi Nachman of Bratzlav')
  ) v(name)
  where not exists (select 1 from public.people p where p.name = v.name);

  insert into public.songs (id, title, display_artist, first_line, hook, text_id, card_line, year_written, year_written_precision, meter, tonality, vibe, notes, notes_source) values
    ('f8003192-198a-4749-a2bd-896724959c83', 'Abanibi', 'Nurit Hirsh', null, null, null, 'writers', 1978, 'exact', null, null, null, 'Nurit Hirsh wrote the music and Ehud Manor the Hebrew lyrics for this playful love song, which Izhar Cohen and Alphabeta performed to win Israel the 1978 Eurovision Song Contest. The title hides “ani ohev otach” (I love you) inside a children''s secret-language wordplay, and Shireinu I prints William Dreskin''s singable English translation beside the Hebrew.', 'ai'),
    ('3deb80f2-65f0-412c-9f86-9664530da195', 'Achshav', 'Traditional Israeli', null, null, null, 'writers', null, 'exact', null, null, null, 'A folk round from the Jezreel Valley''s pioneering era, printed in Shireinu I among the Israeli folk songs with no composer credited for either the words or the tune.', 'ai'),
    ('898e498c-7858-48c6-a50f-9aa56a1795db', 'Al Kol Eileh', 'Naomi Shemer', null, null, null, 'writers', 1980, 'exact', null, null, null, 'Naomi Shemer wrote this bittersweet, hopeful song in 1980; Jeff Klepper and Dan Freelander wrote the English lyrics sung in Reform congregations and camps. It has become one of the best-loved modern Hebrew songs of resilience, often sung on Jewish holidays and at times of communal grief.', 'ai'),
    ('9b5c15a8-648c-4019-85f0-c8bb6a2ba18c', 'Erev Ba', 'Arie Levanson', null, null, null, 'writers', null, 'exact', null, null, null, 'Arie Levanson set Oded Avishar''s pastoral evening poem as this gentle Israeli song, printed in Shireinu I alongside two other classic evening songs, “Erev Shel Shoshanim” and “Esa Einai.”', 'ai'),
    ('3b5c4d91-6504-4527-96b0-2ab2d5d7f1dd', 'Eretz Yisraeil Sheli', 'Datiyah Ben-Dor', null, null, null, 'writers', null, 'exact', null, null, null, 'Datiyah Ben-Dor wrote both the words and music of this five-verse children''s song about the land of Israel, a staple of Israeli and Jewish day-school and camp songbooks.', 'ai'),
    ('d44f2702-8330-4020-a817-9ffbcd86314c', 'HaFinjan', 'Moshe Wilensky', null, null, null, 'writers', null, 'exact', null, null, null, 'Moshe Wilensky set Chayim Chefer''s words about brewing coffee (a finjan) around the campfire, a Palmach-era song that became a fixture of Israeli campfire singing.', 'ai'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'Hatikvah', 'Naphtali Imber', null, 'Od lo avda tikvateinu', null, 'writers', 1878, 'exact', null, null, null, 'Naphtali Imber wrote the poem “Tikvateinu” in 1878; the melody, adapted from a Moldavian/Romanian folk tune by early settlers and often credited to Samuel Cohen, became “Hatikvah” and was adopted as Israel''s national anthem in 1948, formally confirmed by the Knesset in 2004.', 'ai'),
    ('b43add93-c60b-4ea6-916f-6f18b6d8bba3', 'Lach Y''rushalayim', 'Eli Rubinstein', null, null, null, 'writers', null, 'exact', null, null, null, 'Eli Rubinstein set Amos Etinger''s words in praise of Jerusalem, one of many modern Hebrew songs devoted to the city.', 'ai'),
    ('daab0c25-0b24-480e-a73f-f2ecd59a4947', 'Lu Y''hi', 'Naomi Shemer', null, null, null, 'writers', 1973, 'exact', null, null, null, 'Naomi Shemer wrote “Lu Y''hi” (“May It Be”) in October 1973, during the Yom Kippur War, taking the song''s refrain from the Beatles'' “Let It Be” and turning it into a Hebrew prayer of hope for soldiers'' safe return. It remains one of the most widely sung modern Hebrew songs of hope in hard times.', 'ai'),
    ('838334b1-b583-4ea4-9542-b03208917409', 'Mayim', 'Emanuel Amiran', null, null, null, 'writers', 1937, 'exact', null, null, null, 'Emanuel Amiran set the words of Isaiah 12:3, “u''she''avtem mayim b''sasson” (you shall draw water with joy), as this Israeli folk-dance song, one of the best-known hora tunes from the Mandate-era pioneering period.', 'ai'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'Tzenah Tzenah', 'Issachar Miron, Julius Grossman', null, null, null, 'writers', 1941, 'exact', null, null, null, 'Issachar Miron and Julius Grossman wrote this pioneer-era song in 1941; it became an international hit after Pete Seeger and the Weavers recorded an English version in the early 1950s, and Shireinu I prints it as a three-part round.', 'ai'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'Y''rushalayim Shel Zahav', 'Naomi Shemer', null, null, null, 'writers', 1967, 'exact', null, null, null, 'Naomi Shemer wrote “Jerusalem of Gold” for the 1967 Israel Song Festival, performed by Shuli Natan; its evocation of a longed-for, divided Jerusalem took on new resonance weeks later when the Old City was reunified in the Six-Day War, and it remains one of the most beloved modern Hebrew songs.', 'ai'),
    ('7f80c099-a591-4e50-ae26-5d3f14a99b36', 'Zum Gali Gali', 'Traditional Israeli', null, null, null, 'writers', null, 'exact', null, null, null, 'A chalutzim (pioneer) folk song celebrating agricultural labor in the land of Israel, printed in Shireinu I as a two-part round with no credited composer.', 'ai'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'Chai', 'Avi Toledano', null, 'Chai, chai, chai', null, 'writers', 1983, 'exact', null, null, null, 'Avi Toledano wrote the melody and Ehud Manor the words for “Chai” (“Alive”), performed by Ofra Haza as Israel''s entry at the 1983 Eurovision Song Contest, where it placed second. Its chorus, “Am Yisrael chai” (the people of Israel live), has made it an anthem of Jewish endurance.', 'ai'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'Ein Li Eretz Acheret', 'Corinne Allal', null, null, null, 'writers', 1986, 'exact', null, null, null, 'Corinne Allal wrote the music and Ehud Manor the words for “I Have No Other Country,” first recorded by Gali Atari in 1986. Its ambivalent love for a flawed homeland has made it a recurring anthem at Israeli protests across the political spectrum.', 'ai'),
    ('4cd71163-e5bc-4a9f-860c-c67672e3de21', 'Machar', 'Naomi Shemer', null, null, null, 'writers', null, 'exact', null, null, null, 'Naomi Shemer''s “Tomorrow” imagines an optimistic future for Israel in four verses, each picturing a different hoped-for change; it is one of several Shemer songs of hope printed across the two Shireinu volumes alongside “Lu Y''hi.”', 'ai'),
    ('7672069f-c046-4894-951b-1719af22ae7c', 'Eretz Zavat Chalav', 'Eli Gamliel', null, null, null, 'writers', null, 'exact', null, null, null, 'Eli Gamliel set the words of Exodus 3:8, describing the promised “land flowing with milk and honey,” as this two-part round printed in Shireinu I''s section for multiple voices.', 'ai'),
    ('e7ffe50e-d47d-4eb5-a36f-882c27575322', 'Hei Artzeinu', 'Traditional', null, null, null, 'writers', null, 'exact', null, null, null, 'Shireinu I credits this round''s melody as an African folk song, one of several items in its “Multiple Voices and Rounds” section drawn from outside Ashkenazi or Israeli tradition; it is usually sung as a three-part round.', 'ai'),
    ('ec59d3b3-6890-4251-8925-d30bae298fa1', 'Hinei Rakevet', 'Traditional Israeli', null, null, null, 'writers', null, 'exact', null, null, null, 'A traditional Israeli children''s song about a train, sung as a three-part round and printed in Shireinu I among its rounds and camp songs.', 'ai'),
    ('f2c094d3-cceb-4496-aea6-cf88fdb12daa', 'Lo Ira', 'Israel Fuchs', null, null, null, 'writers', null, 'exact', null, null, null, 'Israel Fuchs set the words of Psalm 3:7-8, “I will not fear,” as this two-part round printed in Shireinu I''s rounds section.', 'ai'),
    ('9246a419-1766-44e6-bf65-4b53c5473dbd', 'Heiveinu Shalom Aleichem', 'Traditional', null, null, null, 'writers', null, 'exact', null, null, null, 'A traditional welcome song whose words, “we bring you peace,” are often sung to greet guests at camp or synagogue gatherings; Shireinu I prints it with no credited composer.', 'ai'),
    ('f50289b6-f6eb-473d-889b-20bb5bd2708d', 'Rock O'' My Soul', 'Traditional', null, null, null, 'writers', null, 'exact', null, null, null, 'A traditional African American spiritual, its title drawn from the image of resting “in the bosom of Abraham”; Shireinu I prints it as a three-part round with no credited composer.', 'ai'),
    ('de920571-a140-4ab6-a92a-e8a7c995a914', 'Az Der Rebbe Est', 'Traditional Chassidic', null, null, null, 'writers', null, 'exact', null, null, null, 'A Chassidic folk song (“When the Rebbe Eats”) describing the Rebbe''s followers imitating each of his table gestures in turn, a well-known piece of Yiddish humor sung at communal gatherings; printed in Shireinu I with no credited composer.', 'ai'),
    ('0208b405-19da-48a9-8cd2-13e39883c21f', 'David Melech Yisraeil', 'Nachum Frankel', null, null, null, 'writers', null, 'exact', null, null, null, 'Nachum Frankel set this line from the Babylonian Talmud (Rosh Hashanah 25a), “David, King of Israel, lives and endures,” as a song associated with Melaveh Malkah, the meal marking the close of Shabbat.', 'ai'),
    ('9b041df8-00c7-4195-944c-12d8fc3acd56', 'Just Another Foreigner', 'Joel Sussman', null, null, null, 'writers', null, 'exact', null, null, null, 'Robbie Solomon and Joel Sussman wrote this song about Jewish immigration and belonging, touching on Operation Solomon''s rescue of Ethiopian Jews and the resettlement of Soviet Jewry, communities that have faced being treated as outsiders even within the Jewish people.', 'ai'),
    ('a822efd3-ac25-4aae-8d64-d5ae8f94f198', 'Sabbath Prayer', 'Jerry Bock', null, null, null, 'writers', null, 'exact', null, null, null, 'Jerry Bock and Sheldon Harnick wrote this prayer for Fiddler on the Roof (1964), sung by Tevye''s family over the Shabbat candles; it has since become a staple at communal Shabbat tables well beyond the show itself.', 'ai'),
    ('2446a9b3-2256-49a2-a469-9a2b95ffe300', 'Siman Tov', 'Traditional Chassidic', null, null, null, 'writers', null, 'exact', null, null, null, 'A Chassidic folk song of simcha (“Siman Tov U''Mazal Tov,” a good sign and good fortune), sung at weddings, Bar and Bat Mitzvahs and other celebrations; Shireinu I prints it with no credited composer.', 'ai'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'Tumbalalaikah', 'Traditional Yiddish', null, null, null, 'writers', null, 'exact', null, null, null, 'A Yiddish folk riddle-song about courtship, its title built from “tumba,” a nonsense refrain, and “balalaika,” the stringed instrument; Teddi Schwartz and Arthur Kevess wrote the widely sung English translation.', 'ai'),
    ('b129d3a5-2abc-467d-9e83-8642ac9b19fa', 'Rozhinkes Mit Mandlen', 'Avrom Goldfadn', null, null, null, 'writers', 1880, 'circa', null, null, null, 'Avrom Goldfadn, the father of Yiddish theater, wrote “Raisins and Almonds” as a lullaby for his 1880 operetta Shulamis; it became one of the best-known Yiddish songs, often sung on its own at Jewish gatherings and in Yiddish theater revues.', 'ai'),
    ('b53015de-b9f7-480e-b98d-4113a5960ff9', 'L''shanah HaBa-ah', 'Traditional', null, 'L''shanah haba-ah birushalayim', null, 'writers', null, 'exact', null, null, null, 'A traditional setting of the Passover Haggadah''s closing line, “Next year in Jerusalem,” sung at the end of the seder; Shireinu I prints it with no credited composer.', 'ai'),
    ('e3db8732-d0ff-4969-beb5-b401d03d3f49', 'Pharaoh Pharaoh', 'Richard Berry', null, null, null, 'writers', 1957, 'exact', null, null, null, 'This Passover singalong sets new words about the Exodus (“Pharaoh, Pharaoh, oh baby, let my people go”) to Richard Berry''s 1957 “Louie Louie” melody. Shireinu I credits the adaptation to Mah Tovu (Stacy Beyer, Ken Chasen and Josh Zweiback), whose 1999 recording popularized it as a camp and Hebrew-school favorite.', 'ai'),
    ('f96ef059-cad4-4285-b6f5-9633a092c901', 'Lo Yarei-u/V''chit''tu', 'William Sharlin, Ezri Gabbai', null, null, null, 'writers', null, 'exact', null, null, null, 'William Sharlin set Isaiah 11:9 (“they shall not hurt nor destroy”) and Ezri Gabbai set Isaiah 2:4 (“they shall beat their swords into plowshares”) as companion settings of the prophetic vision of peace, printed together in Shireinu I.', 'ai'),
    ('2d1480c9-4bdb-4ebd-a1e4-81eba239ed54', 'Nolad''ti LaShalom', 'Uzi Hitman', null, null, null, 'writers', null, 'exact', null, null, null, 'Uzi Hitman wrote “I Was Born for Peace,” one of several Hebrew songs of peace he composed across a career as one of Israel''s best-loved children''s and popular songwriters.', 'ai'),
    ('a1cfd673-3147-4156-9895-bebebafc4c1b', 'Not By Might – Not By Power', 'Debbie Friedman', null, null, null, 'writers', 1974, 'exact', null, null, null, 'Debbie Friedman wrote this 1974 song setting Zechariah 4:6, “not by might and not by power, but by spirit alone,” into one of her best-known calls for peace, widely sung in Reform and Reconstructionist congregations.', 'ai'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'Shir LaShalom', 'Yair Rosenblum', null, null, null, 'writers', 1969, 'exact', null, null, null, 'Yair Rosenblum set Ya''akov Rotblitt''s words as “The Song for Peace” for an Israeli army entertainment troupe in 1969; it became Israel''s best-known peace anthem and, after Yitzhak Rabin was seen singing it moments before his 1995 assassination, a symbol of mourning for the peace process as well.', 'ai'),
    ('33d5cbbe-3107-4442-b9eb-4196791a83a1', 'Od Yavo Salaam', 'Mosh Ben-Ari', null, 'Salaam, salaam', null, 'writers', null, 'exact', null, null, null, 'Mosh Ben-Ari, formerly of the band Sheva, wrote “Od Yavo Salaam” (“Peace Will Yet Come”), blending the Hebrew and Arabic words for peace (shalom and salaam) into one of the best-known contemporary Israeli peace songs.', 'ai'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'Eili Eili', 'David Zehavi', null, null, null, 'writers', 1942, 'exact', null, null, null, 'Hannah Senesh, the Hungarian-Jewish paratrooper executed in 1944 after being captured on a rescue mission into Nazi-occupied Hungary, wrote this poem in 1942; David Zehavi''s setting of it (“O Lord, My God”) has become one of the defining songs of Holocaust memory.', 'ai'),
    ('24f905a4-ce50-41ea-be59-dba1a7adc532', 'The Last Butterfly', 'Lisa Glatzer Shenson', null, null, null, 'writers', 1942, 'exact', null, null, null, 'Lisa Glatzer Shenson set “The Butterfly,” the poem Pavel Friedman wrote in the Terezín concentration camp in 1942. Friedman was deported to Auschwitz in 1944, where he was murdered; the poem is one of the best-known pieces from I Never Saw Another Butterfly, the anthology of writing and art by people held at Terezín.', 'ai'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'Zog Nit Keyn Mol', 'Daniil and Dmitri Pokrass', null, 'Mir zaynen do', null, 'writers', 1943, 'exact', null, null, null, 'Hirsh Glik, a young poet in the Vilna Ghetto, wrote “Zog Nit Keyn Mol” (“Never Say”) in 1943 after news reached the ghetto of the Warsaw Ghetto uprising, setting it to a march by the Soviet composers Daniil and Dmitri Pokrass. It became the anthem of Jewish partisan resistance during the Holocaust and is still sung at Holocaust memorial observances worldwide.', 'ai'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'Ashrei HaGafrur', 'Lawrence Avery', null, null, null, 'writers', 1944, 'exact', null, null, null, 'Hannah Senesh wrote the Hebrew poem “Blessed Is the Match” shortly before her capture and execution in 1944 for leading a rescue mission into Nazi-occupied Hungary; Lawrence Avery wrote this musical setting and English text, one of several melodies composed for her best-known poem.', 'ai'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'Gesher Tzar M''od', 'Baruch Chait', null, null, null, 'writers', null, 'exact', null, null, null, 'Baruch Chait set Rabbi Nachman of Bratzlav''s teaching, “the whole world is a very narrow bridge, and the main thing is not to be afraid,” as this widely sung Hebrew song of courage and hope.', 'ai'),
    ('a9609bee-8d13-41bc-aaf1-58082c33794e', 'The Hope', 'Rick Recht', null, null, null, 'writers', 2003, 'exact', null, null, null, 'Rick Recht wrote this contemporary rock song around the words of Naphtali Imber''s “Hatikvah,” using the anthem''s refrain as its own chorus; it has become a popular concert and camp song in Reform and other non-Orthodox communities.', 'ai'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'Dona Dona', 'Sholom Secunda', null, null, null, 'writers', null, 'exact', null, null, null, 'Sholom Secunda composed “Dona Dona” (originally “Dana Dana”) with words by Aaron Zeitlin for the 1940-41 Yiddish stage musical Esterke. Arthur Kevess and Teddi Schwartz''s English translation, and recordings by Joan Baez and others, carried its parable of a calf being led to slaughter far beyond the Yiddish stage. It was not previously in the catalogue.', 'ai')
  on conflict (id) do nothing;

  insert into public.song_alternate_titles (song_id, title)
  select v.song_id::uuid, v.title from (values
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'Hatikva'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'התקווה'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'Yerushalayim Shel Zahav'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'Jerusalem of Gold'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'ירושלים של זהב'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'Tzena Tzena'),
    ('838334b1-b583-4ea4-9542-b03208917409', 'Mayim Mayim'),
    ('7f80c099-a591-4e50-ae26-5d3f14a99b36', 'Zum Gali'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'Alive'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'I Have No Other Country'),
    ('4cd71163-e5bc-4a9f-860c-c67672e3de21', 'Tomorrow'),
    ('daab0c25-0b24-480e-a73f-f2ecd59a4947', 'May It Be'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'The Song for Peace'),
    ('33d5cbbe-3107-4442-b9eb-4196791a83a1', 'Salaam'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'Blessed Is the Match'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'Song of the Partisans'),
    ('b129d3a5-2abc-467d-9e83-8642ac9b19fa', 'Raisins and Almonds'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'Tumbalalaika'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'Dana Dana'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'O Lord, My God')
  ) v(song_id, title);

  insert into public.song_composers (song_id, person_id)
  select distinct v.song_id::uuid, p.id from (values
    ('f8003192-198a-4749-a2bd-896724959c83', 'Nurit Hirsh'),
    ('3deb80f2-65f0-412c-9f86-9664530da195', 'Traditional'),
    ('898e498c-7858-48c6-a50f-9aa56a1795db', 'Naomi Shemer'),
    ('9b5c15a8-648c-4019-85f0-c8bb6a2ba18c', 'Arie Levanson'),
    ('3b5c4d91-6504-4527-96b0-2ab2d5d7f1dd', 'Datiyah Ben-Dor'),
    ('d44f2702-8330-4020-a817-9ffbcd86314c', 'Moshe Wilensky'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'Traditional'),
    ('b43add93-c60b-4ea6-916f-6f18b6d8bba3', 'Eli Rubinstein'),
    ('daab0c25-0b24-480e-a73f-f2ecd59a4947', 'Naomi Shemer'),
    ('838334b1-b583-4ea4-9542-b03208917409', 'Emanuel Amiran'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'Issachar Miron'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'Julius Grossman'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'Naomi Shemer'),
    ('7f80c099-a591-4e50-ae26-5d3f14a99b36', 'Traditional'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'Avi Toledano'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'Corinne Allal'),
    ('4cd71163-e5bc-4a9f-860c-c67672e3de21', 'Naomi Shemer'),
    ('7672069f-c046-4894-951b-1719af22ae7c', 'Eli Gamliel'),
    ('e7ffe50e-d47d-4eb5-a36f-882c27575322', 'Traditional'),
    ('ec59d3b3-6890-4251-8925-d30bae298fa1', 'Traditional'),
    ('f2c094d3-cceb-4496-aea6-cf88fdb12daa', 'Israel Fuchs'),
    ('9246a419-1766-44e6-bf65-4b53c5473dbd', 'Traditional'),
    ('f50289b6-f6eb-473d-889b-20bb5bd2708d', 'Traditional'),
    ('de920571-a140-4ab6-a92a-e8a7c995a914', 'Traditional'),
    ('0208b405-19da-48a9-8cd2-13e39883c21f', 'Nachum Frankel'),
    ('9b041df8-00c7-4195-944c-12d8fc3acd56', 'Joel Sussman'),
    ('a822efd3-ac25-4aae-8d64-d5ae8f94f198', 'Jerry Bock'),
    ('2446a9b3-2256-49a2-a469-9a2b95ffe300', 'Traditional'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'Traditional'),
    ('b129d3a5-2abc-467d-9e83-8642ac9b19fa', 'Avrom Goldfadn'),
    ('b53015de-b9f7-480e-b98d-4113a5960ff9', 'Traditional'),
    ('e3db8732-d0ff-4969-beb5-b401d03d3f49', 'Richard Berry'),
    ('f96ef059-cad4-4285-b6f5-9633a092c901', 'William Sharlin'),
    ('f96ef059-cad4-4285-b6f5-9633a092c901', 'Ezri Gabbai'),
    ('2d1480c9-4bdb-4ebd-a1e4-81eba239ed54', 'Uzi Hitman'),
    ('a1cfd673-3147-4156-9895-bebebafc4c1b', 'Debbie Friedman'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'Yair Rosenblum'),
    ('33d5cbbe-3107-4442-b9eb-4196791a83a1', 'Mosh Ben-Ari'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'David Zehavi'),
    ('24f905a4-ce50-41ea-be59-dba1a7adc532', 'Lisa Glatzer Shenson'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'Daniil Pokrass'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'Dmitri Pokrass'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'Lawrence Avery'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'Baruch Chait'),
    ('a9609bee-8d13-41bc-aaf1-58082c33794e', 'Rick Recht'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'Sholom Secunda'),
    ('eb54e4c2-d150-4f8d-9228-05be65ca0ece', 'Joseph Hadar'),
    ('81cb7106-c266-4f03-a9c7-3cade6e3f127', 'Traditional'),
    ('142a2470-5737-42a3-a977-0c6c54a9ba89', 'Ruth Pelham')
  ) v(song_id, name)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  on conflict do nothing;

  insert into public.song_lyricists (song_id, person_id, part)
  select distinct v.song_id::uuid, p.id, 'added' from (values
    ('f8003192-198a-4749-a2bd-896724959c83', 'Ehud Manor'),
    ('d44f2702-8330-4020-a817-9ffbcd86314c', 'Chayim Chefer'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'Naphtali Imber'),
    ('b43add93-c60b-4ea6-916f-6f18b6d8bba3', 'Amos Etinger'),
    ('9b5c15a8-648c-4019-85f0-c8bb6a2ba18c', 'Oded Avishar'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'Ehud Manor'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'Ehud Manor'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'Teddi Schwartz'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'Arthur Kevess'),
    ('9b041df8-00c7-4195-944c-12d8fc3acd56', 'Robbie Solomon'),
    ('9b041df8-00c7-4195-944c-12d8fc3acd56', 'Joel Sussman'),
    ('a822efd3-ac25-4aae-8d64-d5ae8f94f198', 'Sheldon Harnick'),
    ('f96ef059-cad4-4285-b6f5-9633a092c901', 'William Sharlin'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'Ya''akov Rotblitt'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'Hannah Senesh'),
    ('24f905a4-ce50-41ea-be59-dba1a7adc532', 'Pavel Friedman'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'Hirsh Glik'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'Hannah Senesh'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'Rabbi Nachman of Bratzlav'),
    ('a9609bee-8d13-41bc-aaf1-58082c33794e', 'Naphtali Imber'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'Aaron Zeitlin'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'Arthur Kevess'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'Teddi Schwartz')
  ) v(song_id, name)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  on conflict do nothing;

  insert into public.song_tags (song_id, tag_id, context)
  select distinct v.song_id::uuid, t.id, v.context from (values
    ('f8003192-198a-4749-a2bd-896724959c83', 'culture', 'Israeli', 'general'),
    ('f8003192-198a-4749-a2bd-896724959c83', 'genre', 'Pop', 'general'),
    ('f8003192-198a-4749-a2bd-896724959c83', 'language', 'Hebrew', 'general'),
    ('3deb80f2-65f0-412c-9f86-9664530da195', 'culture', 'Israeli', 'general'),
    ('3deb80f2-65f0-412c-9f86-9664530da195', 'form', 'Round / Canon', 'general'),
    ('3deb80f2-65f0-412c-9f86-9664530da195', 'language', 'Hebrew', 'general'),
    ('898e498c-7858-48c6-a50f-9aa56a1795db', 'culture', 'Israeli', 'general'),
    ('898e498c-7858-48c6-a50f-9aa56a1795db', 'theme', 'Hope', 'general'),
    ('898e498c-7858-48c6-a50f-9aa56a1795db', 'language', 'Hebrew', 'general'),
    ('9b5c15a8-648c-4019-85f0-c8bb6a2ba18c', 'culture', 'Israeli', 'general'),
    ('9b5c15a8-648c-4019-85f0-c8bb6a2ba18c', 'theme', 'Nature', 'general'),
    ('9b5c15a8-648c-4019-85f0-c8bb6a2ba18c', 'language', 'Hebrew', 'general'),
    ('3b5c4d91-6504-4527-96b0-2ab2d5d7f1dd', 'culture', 'Israeli', 'general'),
    ('3b5c4d91-6504-4527-96b0-2ab2d5d7f1dd', 'genre', 'Children''s Music', 'general'),
    ('3b5c4d91-6504-4527-96b0-2ab2d5d7f1dd', 'language', 'Hebrew', 'general'),
    ('d44f2702-8330-4020-a817-9ffbcd86314c', 'culture', 'Israeli', 'general'),
    ('d44f2702-8330-4020-a817-9ffbcd86314c', 'theme', 'Nostalgia', 'general'),
    ('d44f2702-8330-4020-a817-9ffbcd86314c', 'language', 'Hebrew', 'general'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'culture', 'Israeli', 'general'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'theme', 'Hope', 'general'),
    ('fa5bb0d7-7517-4972-be70-9884d5b068ae', 'language', 'Hebrew', 'general'),
    ('b43add93-c60b-4ea6-916f-6f18b6d8bba3', 'culture', 'Israeli', 'general'),
    ('b43add93-c60b-4ea6-916f-6f18b6d8bba3', 'theme', 'Home', 'general'),
    ('b43add93-c60b-4ea6-916f-6f18b6d8bba3', 'language', 'Hebrew', 'general'),
    ('daab0c25-0b24-480e-a73f-f2ecd59a4947', 'culture', 'Israeli', 'general'),
    ('daab0c25-0b24-480e-a73f-f2ecd59a4947', 'theme', 'Hope', 'general'),
    ('daab0c25-0b24-480e-a73f-f2ecd59a4947', 'language', 'Hebrew', 'general'),
    ('838334b1-b583-4ea4-9542-b03208917409', 'culture', 'Israeli', 'general'),
    ('838334b1-b583-4ea4-9542-b03208917409', 'genre', 'Folk', 'general'),
    ('838334b1-b583-4ea4-9542-b03208917409', 'language', 'Hebrew', 'general'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'culture', 'Israeli', 'general'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'form', 'Round / Canon', 'general'),
    ('e0553360-e4e1-4a37-8408-3ea8dbabc13a', 'language', 'Hebrew', 'general'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'culture', 'Israeli', 'general'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'theme', 'Home', 'general'),
    ('bbf4b3e2-a1a7-451e-84e9-4bac69a64376', 'language', 'Hebrew', 'general'),
    ('7f80c099-a591-4e50-ae26-5d3f14a99b36', 'culture', 'Israeli', 'general'),
    ('7f80c099-a591-4e50-ae26-5d3f14a99b36', 'form', 'Round / Canon', 'general'),
    ('7f80c099-a591-4e50-ae26-5d3f14a99b36', 'language', 'Hebrew', 'general'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'culture', 'Israeli', 'general'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'genre', 'Pop', 'general'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'theme', 'Hope', 'general'),
    ('5ac76dde-7c90-423c-8c99-76b45736bb76', 'language', 'Hebrew', 'general'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'culture', 'Israeli', 'general'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'theme', 'Home', 'general'),
    ('eceb5db1-c6e5-4648-b21b-51b3cab474e2', 'language', 'Hebrew', 'general'),
    ('4cd71163-e5bc-4a9f-860c-c67672e3de21', 'culture', 'Israeli', 'general'),
    ('4cd71163-e5bc-4a9f-860c-c67672e3de21', 'theme', 'Hope', 'general'),
    ('4cd71163-e5bc-4a9f-860c-c67672e3de21', 'language', 'Hebrew', 'general'),
    ('7672069f-c046-4894-951b-1719af22ae7c', 'culture', 'Israeli', 'general'),
    ('7672069f-c046-4894-951b-1719af22ae7c', 'form', 'Round / Canon', 'general'),
    ('7672069f-c046-4894-951b-1719af22ae7c', 'language', 'Hebrew', 'general'),
    ('e7ffe50e-d47d-4eb5-a36f-882c27575322', 'form', 'Round / Canon', 'general'),
    ('e7ffe50e-d47d-4eb5-a36f-882c27575322', 'language', 'Hebrew', 'general'),
    ('ec59d3b3-6890-4251-8925-d30bae298fa1', 'culture', 'Israeli', 'general'),
    ('ec59d3b3-6890-4251-8925-d30bae298fa1', 'form', 'Round / Canon', 'general'),
    ('ec59d3b3-6890-4251-8925-d30bae298fa1', 'genre', 'Children''s Music', 'general'),
    ('f2c094d3-cceb-4496-aea6-cf88fdb12daa', 'culture', 'Israeli', 'general'),
    ('f2c094d3-cceb-4496-aea6-cf88fdb12daa', 'form', 'Round / Canon', 'general'),
    ('f2c094d3-cceb-4496-aea6-cf88fdb12daa', 'theme', 'Faith', 'general'),
    ('9246a419-1766-44e6-bf65-4b53c5473dbd', 'theme', 'Peace', 'general'),
    ('9246a419-1766-44e6-bf65-4b53c5473dbd', 'language', 'Hebrew', 'general'),
    ('f50289b6-f6eb-473d-889b-20bb5bd2708d', 'genre', 'Spiritual', 'general'),
    ('f50289b6-f6eb-473d-889b-20bb5bd2708d', 'culture', 'African American', 'general'),
    ('f50289b6-f6eb-473d-889b-20bb5bd2708d', 'form', 'Round / Canon', 'general'),
    ('de920571-a140-4ab6-a92a-e8a7c995a914', 'community', 'Hasidic', 'general'),
    ('de920571-a140-4ab6-a92a-e8a7c995a914', 'language', 'Yiddish', 'general'),
    ('de920571-a140-4ab6-a92a-e8a7c995a914', 'theme', 'Humor', 'general'),
    ('0208b405-19da-48a9-8cd2-13e39883c21f', 'theme', 'Faith', 'general'),
    ('0208b405-19da-48a9-8cd2-13e39883c21f', 'occasion', 'Havdalah', 'general'),
    ('0208b405-19da-48a9-8cd2-13e39883c21f', 'language', 'Hebrew', 'general'),
    ('9b041df8-00c7-4195-944c-12d8fc3acd56', 'theme', 'Exile & Migration', 'general'),
    ('9b041df8-00c7-4195-944c-12d8fc3acd56', 'theme', 'Justice', 'general'),
    ('a822efd3-ac25-4aae-8d64-d5ae8f94f198', 'genre', 'Broadway & Musical Theatre', 'general'),
    ('a822efd3-ac25-4aae-8d64-d5ae8f94f198', 'community', 'Ashkenazi', 'general'),
    ('a822efd3-ac25-4aae-8d64-d5ae8f94f198', 'occasion', 'Shabbat', 'general'),
    ('2446a9b3-2256-49a2-a469-9a2b95ffe300', 'community', 'Hasidic', 'general'),
    ('2446a9b3-2256-49a2-a469-9a2b95ffe300', 'occasion', 'Wedding', 'general'),
    ('2446a9b3-2256-49a2-a469-9a2b95ffe300', 'theme', 'Celebration', 'general'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'community', 'Ashkenazi', 'general'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'language', 'Yiddish', 'general'),
    ('5f51b683-ce8d-4c77-b89e-a96e7ff74d93', 'theme', 'Romance', 'general'),
    ('b129d3a5-2abc-467d-9e83-8642ac9b19fa', 'community', 'Ashkenazi', 'general'),
    ('b129d3a5-2abc-467d-9e83-8642ac9b19fa', 'language', 'Yiddish', 'general'),
    ('b129d3a5-2abc-467d-9e83-8642ac9b19fa', 'form', 'Lullaby', 'general'),
    ('b53015de-b9f7-480e-b98d-4113a5960ff9', 'occasion', 'Passover', 'general'),
    ('b53015de-b9f7-480e-b98d-4113a5960ff9', 'theme', 'Hope', 'general'),
    ('b53015de-b9f7-480e-b98d-4113a5960ff9', 'language', 'Hebrew', 'general'),
    ('e3db8732-d0ff-4969-beb5-b401d03d3f49', 'occasion', 'Passover', 'general'),
    ('e3db8732-d0ff-4969-beb5-b401d03d3f49', 'genre', 'Rock', 'general'),
    ('e3db8732-d0ff-4969-beb5-b401d03d3f49', 'language', 'English', 'general'),
    ('f96ef059-cad4-4285-b6f5-9633a092c901', 'theme', 'Peace', 'general'),
    ('f96ef059-cad4-4285-b6f5-9633a092c901', 'language', 'Hebrew', 'general'),
    ('2d1480c9-4bdb-4ebd-a1e4-81eba239ed54', 'theme', 'Peace', 'general'),
    ('2d1480c9-4bdb-4ebd-a1e4-81eba239ed54', 'culture', 'Israeli', 'general'),
    ('2d1480c9-4bdb-4ebd-a1e4-81eba239ed54', 'language', 'Hebrew', 'general'),
    ('a1cfd673-3147-4156-9895-bebebafc4c1b', 'theme', 'Peace', 'general'),
    ('a1cfd673-3147-4156-9895-bebebafc4c1b', 'theme', 'Faith', 'general'),
    ('a1cfd673-3147-4156-9895-bebebafc4c1b', 'language', 'English', 'general'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'theme', 'Peace', 'general'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'culture', 'Israeli', 'general'),
    ('3683af54-a804-495b-a658-1aeba81d1d03', 'language', 'Hebrew', 'general'),
    ('33d5cbbe-3107-4442-b9eb-4196791a83a1', 'theme', 'Peace', 'general'),
    ('33d5cbbe-3107-4442-b9eb-4196791a83a1', 'culture', 'Israeli', 'general'),
    ('33d5cbbe-3107-4442-b9eb-4196791a83a1', 'language', 'Hebrew', 'general'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'theme', 'History', 'general'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'theme', 'Faith', 'general'),
    ('4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b', 'language', 'Hebrew', 'general'),
    ('24f905a4-ce50-41ea-be59-dba1a7adc532', 'theme', 'History', 'general'),
    ('24f905a4-ce50-41ea-be59-dba1a7adc532', 'language', 'English', 'general'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'theme', 'History', 'general'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'theme', 'Courage', 'general'),
    ('3cdb1ec3-86e5-4d8f-87b6-93c713d95560', 'language', 'Yiddish', 'general'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'theme', 'History', 'general'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'theme', 'Faith', 'general'),
    ('c7568f53-0bd5-461b-ac85-21eaf86ad5e2', 'language', 'Hebrew', 'general'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'theme', 'Courage', 'general'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'theme', 'Hope', 'general'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'community', 'Breslov', 'general'),
    ('b73a1f36-f410-49a5-ab34-2a6ec82980b3', 'language', 'Hebrew', 'general'),
    ('a9609bee-8d13-41bc-aaf1-58082c33794e', 'theme', 'Hope', 'general'),
    ('a9609bee-8d13-41bc-aaf1-58082c33794e', 'culture', 'Israeli', 'general'),
    ('a9609bee-8d13-41bc-aaf1-58082c33794e', 'genre', 'Rock', 'general'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'community', 'Ashkenazi', 'general'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'language', 'Yiddish', 'general'),
    ('1f08b869-ca7c-4f8a-bf93-a1c550037f0a', 'theme', 'Loss', 'general')
  ) v(song_id, type, name, context)
  join public.tags t on t.type = v.type and t.name = v.name
  on conflict do nothing;

  -- Three Jewish cards already in the catalogue still showed the subtitle they had before this
  -- batch (a blank field, or a performer credit where Shireinu's own chart names the composer).
  -- Only cards still showing that old subtitle are changed. Ids that don't exist, as on a local
  -- database, change nothing.
  update public.songs s set display_artist = v.new_display, card_line = 'writers', known_by_recording = false
  from (values
    ('eb54e4c2-d150-4f8d-9228-05be65ca0ece'::uuid, null, 'Yosef Hadar'),
    ('81cb7106-c266-4f03-a9c7-3cade6e3f127'::uuid, 'Harry Belafonte, Dick Dale', 'Traditional'),
    ('142a2470-5737-42a3-a977-0c6c54a9ba89'::uuid, null, 'Ruth Pelham')
  ) v(id, old_display, new_display)
  where s.id = v.id
    and coalesce(nullif(s.display_artist, ''), '') = coalesce(v.old_display, '');

  insert into public.collection_entries (collection_id, title_as_printed, song_id)
  select c.id, v.title, v.song_id::uuid from (values
    ('Shireinu', 'Abanibi', 'f8003192-198a-4749-a2bd-896724959c83'),
    ('Shireinu', 'Achshav', '3deb80f2-65f0-412c-9f86-9664530da195'),
    ('Shireinu', 'Al Kol Eileh', '898e498c-7858-48c6-a50f-9aa56a1795db'),
    ('Shireinu', 'Az Der Rebbe Est', 'de920571-a140-4ab6-a92a-e8a7c995a914'),
    ('Shireinu', 'David Melech Yisraeil', '0208b405-19da-48a9-8cd2-13e39883c21f'),
    ('Shireinu', 'Dona Dona', '1f08b869-ca7c-4f8a-bf93-a1c550037f0a'),
    ('Shireinu', 'Down by the Riverside', 'f0fc65a5-c4da-41e9-9b70-4782f6b09bfb'),
    ('Shireinu', 'Eili Eili', '4f81225b-d6d2-4fc0-b85f-cc2c6bf0632b'),
    ('Shireinu', 'Elijah Rock', 'ea548299-8496-40f3-b778-8e7a42145f1b'),
    ('Shireinu', 'Eretz Yisraeil Sheli', '3b5c4d91-6504-4527-96b0-2ab2d5d7f1dd'),
    ('Shireinu', 'Eretz Zavat Chalav', '7672069f-c046-4894-951b-1719af22ae7c'),
    ('Shireinu', 'Erev Ba', '9b5c15a8-648c-4019-85f0-c8bb6a2ba18c'),
    ('Shireinu', 'Erev Shel Shoshanim', 'eb54e4c2-d150-4f8d-9228-05be65ca0ece'),
    ('Shireinu', 'Gesher Tzar M''od', 'b73a1f36-f410-49a5-ab34-2a6ec82980b3'),
    ('Shireinu', 'Go Down Moses (Let My People Go)', 'c3e586e6-ab6e-44de-a680-06e5b93122aa'),
    ('Shireinu', 'HaFinjan', 'd44f2702-8330-4020-a817-9ffbcd86314c'),
    ('Shireinu', 'Hatikvah', 'fa5bb0d7-7517-4972-be70-9884d5b068ae'),
    ('Shireinu', 'Hava Nagilah', '81cb7106-c266-4f03-a9c7-3cade6e3f127'),
    ('Shireinu', 'Hei Artzeinu', 'e7ffe50e-d47d-4eb5-a36f-882c27575322'),
    ('Shireinu', 'Heiveinu Shalom Aleichem', '9246a419-1766-44e6-bf65-4b53c5473dbd'),
    ('Shireinu', 'Hinei Rakevet', 'ec59d3b3-6890-4251-8925-d30bae298fa1'),
    ('Shireinu', 'Just Another Foreigner', '9b041df8-00c7-4195-944c-12d8fc3acd56'),
    ('Shireinu', 'Lach Y''rushalayim', 'b43add93-c60b-4ea6-916f-6f18b6d8bba3'),
    ('Shireinu', 'Let the Rivers', 'fa88fe00-a9cf-5b14-af7c-4a36a8b26d21'),
    ('Shireinu', 'Light One Candle', '87829754-82c2-497b-9e3a-a7119f3547c1'),
    ('Shireinu', 'Lo Ira', 'f2c094d3-cceb-4496-aea6-cf88fdb12daa'),
    ('Shireinu', 'Lo Yarei-u/V''chit''tu', 'f96ef059-cad4-4285-b6f5-9633a092c901'),
    ('Shireinu', 'Lo Yisa Goi', '529ba077-bded-5a2d-b1bb-e4be6a118a1d'),
    ('Shireinu', 'Lo Yisa Goi', 'ba03e168-354d-5f68-82ee-927018788059'),
    ('Shireinu', 'L''shanah HaBa-ah', 'b53015de-b9f7-480e-b98d-4113a5960ff9'),
    ('Shireinu', 'Lu Y''hi', 'daab0c25-0b24-480e-a73f-f2ecd59a4947'),
    ('Shireinu', 'Mayim', '838334b1-b583-4ea4-9542-b03208917409'),
    ('Shireinu', 'Nolad''ti LaShalom', '2d1480c9-4bdb-4ebd-a1e4-81eba239ed54'),
    ('Shireinu', 'Not By Might - Not By Power', 'a1cfd673-3147-4156-9895-bebebafc4c1b'),
    ('Shireinu', 'Pharaoh Pharaoh', 'e3db8732-d0ff-4969-beb5-b401d03d3f49'),
    ('Shireinu', 'Rock O'' My Soul', 'f50289b6-f6eb-473d-889b-20bb5bd2708d'),
    ('Shireinu', 'Sabbath Prayer', 'a822efd3-ac25-4aae-8d64-d5ae8f94f198'),
    ('Shireinu', 'Shalom Chaverim', '373c858f-6c18-4238-bb2e-99c8193dc7b7'),
    ('Shireinu', 'Shir LaShalom', '3683af54-a804-495b-a658-1aeba81d1d03'),
    ('Shireinu', 'Siman Tov', '2446a9b3-2256-49a2-a469-9a2b95ffe300'),
    ('Shireinu', 'Tree of Life', '98add0c7-1f13-4af8-9da6-61aa03ff46c4'),
    ('Shireinu', 'Tumbalalaikah', '5f51b683-ce8d-4c77-b89e-a96e7ff74d93'),
    ('Shireinu', 'Tzenah Tzenah', 'e0553360-e4e1-4a37-8408-3ea8dbabc13a'),
    ('Shireinu', 'Y''rushalayim Shel Zahav', 'bbf4b3e2-a1a7-451e-84e9-4bac69a64376'),
    ('Shireinu', 'Zum Gali Gali', '7f80c099-a591-4e50-ae26-5d3f14a99b36'),
    ('Shireinu', 'Am Yisrael Chai', 'b2e19d23-1f26-4b8e-af86-cbb1e46a1468'),
    ('Shireinu Volume II', 'Acheinu', 'b4f41951-3874-4d19-b130-6af5d70b17ab'),
    ('Shireinu Volume II', 'Anymore (Lo Yisa Goi)', '88f55d46-64e5-5591-a62f-98dc740f1e4f'),
    ('Shireinu Volume II', 'Ashrei HaGafrur (Blessed Is the Match)', 'c7568f53-0bd5-461b-ac85-21eaf86ad5e2'),
    ('Shireinu Volume II', 'Avinu Shebashamayim (Prayer for the State of Israel)', 'ace43ee2-354e-4bc3-8404-fe1284640570'),
    ('Shireinu Volume II', 'Avinu Shebashamayim (Prayer for the State of Israel)', 'a5b51530-2108-4385-bb1f-d2280ee35ce8'),
    ('Shireinu Volume II', 'Chai', '5ac76dde-7c90-423c-8c99-76b45736bb76'),
    ('Shireinu Volume II', 'Ein Li Eretz Acheret', 'eceb5db1-c6e5-4648-b21b-51b3cab474e2'),
    ('Shireinu Volume II', 'Lifespan', '1e1355fb-f98a-4e9b-ae55-1030994850da'),
    ('Shireinu Volume II', 'Machar', '4cd71163-e5bc-4a9f-860c-c67672e3de21'),
    ('Shireinu Volume II', 'Mourning Into Dancing', '47f747eb-920a-451d-ba69-a80f2dcad716'),
    ('Shireinu Volume II', 'Od Yavo / Salaam', '33d5cbbe-3107-4442-b9eb-4196791a83a1'),
    ('Shireinu Volume II', 'One Day', 'f76437fe-6d14-4e2a-a9cd-22d580c05162'),
    ('Shireinu Volume II', 'Rozhinkes mit Mandlen', 'b129d3a5-2abc-467d-9e83-8642ac9b19fa'),
    ('Shireinu Volume II', 'The Hope', 'a9609bee-8d13-41bc-aaf1-58082c33794e'),
    ('Shireinu Volume II', 'Turning of the World', '142a2470-5737-42a3-a977-0c6c54a9ba89'),
    ('Shireinu Volume II', 'Zog Nit Keyn Mol', '3cdb1ec3-86e5-4d8f-87b6-93c713d95560')
  ) v(name, title, song_id)
  join public.collections c on c.name = v.name and c.kind = 'songbook'
  on conflict do nothing;

end $$;

-- Refresh planner statistics so search stays fast straight after this load (ENG-246).
analyze public.songs, public.people, public.song_alternate_titles, public.song_composers,
  public.song_lyricists, public.song_tags, public.collections, public.collection_entries;
