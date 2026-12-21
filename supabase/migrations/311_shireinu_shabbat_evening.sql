-- Migration 311: Shabbat evening from the Shireinu songbooks (ENG-240, first of four Shireinu batches).
--
-- The settings Shireinu (Transcontinental Music, 2002) and Shireinu Volume II (2025) print
-- for the Shabbat evening service, from welcoming Shabbat to the closing songs. Each card is
-- one composer's melody, linked to a shared text; Jewish songs get no tune records. Settings
-- already here are linked, with empty fields filled and nothing removed. Composers were
-- checked against a second source; Hebrew and English words come from Sefaria versions
-- whose license allows reuse, or the public-domain Leningrad Codex and JPS 1917 for Bible verses.
-- Shireinu and Shireinu Volume II are added as songbooks, with an entry for every setting.
--
-- Data only. Production only: the guard skips databases without the Oseh Shalom text.

do $$
begin
  if not exists (select 1 from public.texts where id = '5e515c7c-8656-4e2e-8b01-411f08ba0551') then return; end if;

  insert into public.people (name, person_type)
  select v.name, 'person' from (values
    ('Aaron Bensoussan'),
    ('Abie Rotenberg'),
    ('Abraham W. Binder'),
    ('Abraham ibn Ezra'),
    ('Adolf Katchko'),
    ('Alan Goodis'),
    ('Alberto (Ze''ev) Malbergier'),
    ('Allan Naplan'),
    ('Amitai Neeman'),
    ('Andrew Bernard'),
    ('Ari Posner'),
    ('Artie Gumer'),
    ('Aviva Chernick'),
    ('Becky Mann'),
    ('Ben Siegel'),
    ('Benjie Ellen Schiller'),
    ('Beth Schafer'),
    ('Boaz Dorot'),
    ('Chaim Stern'),
    ('Charlie Kramer'),
    ('Chava Mirel'),
    ('Craig Taubman'),
    ('Dan Freelander'),
    ('Dan Nichols'),
    ('Daniel Singer'),
    ('Danny Maseng'),
    ('Daphna Rosenberg'),
    ('David Ehrlich'),
    ('David Goldstein'),
    ('David Shneyer'),
    ('Debbie Friedman'),
    ('Debbie Jacobson'),
    ('Debbie Pinto'),
    ('Deborah Sacks Mintz'),
    ('Doni Zasloff'),
    ('Drorah Setel'),
    ('Elana Arian'),
    ('Elazar Azikri'),
    ('Eliana Light'),
    ('Ellen Allard'),
    ('Ellen Dreskin'),
    ('Emily Luhrs'),
    ('Eric Lindberg'),
    ('Eric Mandell'),
    ('Faith Rogow'),
    ('Gabriel Mann'),
    ('Hadar Orshalimy'),
    ('Hanna Tiferet Siegel'),
    ('Ian Silver'),
    ('Ian Simpson'),
    ('Ilan Diamond'),
    ('Ilan Glazer'),
    ('Isadore Freed'),
    ('Israel Goldfarb'),
    ('Issachar Miron'),
    ('Jacob Spike Kraus'),
    ('Jay Rapoport'),
    ('Jeff Klepper'),
    ('Jeremy Sipe'),
    ('Jodi Sufrin'),
    ('Joel Libava'),
    ('Joel Schwartz'),
    ('Joey Weisenberg'),
    ('Jordan Franzel'),
    ('Josh Nelson'),
    ('Josh Warshawsky'),
    ('Joshua C. Cohen'),
    ('Judith Silver'),
    ('Julie Schorsch'),
    ('Julie Silver'),
    ('Julius Chajes'),
    ('Julius Freudenthal'),
    ('Kayla Dinis'),
    ('Ken Chasen'),
    ('Larry Jonas'),
    ('Leah Goldberg'),
    ('Leon Sher'),
    ('Lior Ben-Hur'),
    ('Lisa Glatzer Shenson'),
    ('Lisa Levine'),
    ('Lisa Silverstein Tzur'),
    ('Loui Dobin'),
    ('Louis Lewandowski'),
    ('Lucy Greenbaum'),
    ('Mark Lipson'),
    ('Marni Dropkin'),
    ('Marsha Attie'),
    ('Marshall Portnoy'),
    ('Mason Cooper'),
    ('Max Helfman'),
    ('Mayta Cohen'),
    ('Meryl Rudy'),
    ('Micha Biton'),
    ('Michael Hunter Ochs'),
    ('Michael Isaacson'),
    ('Michel Twerski'),
    ('Michelle Citrin'),
    ('Mordechai Zeira'),
    ('Moshe Laufer'),
    ('Moshe Rothblum'),
    ('Moshe Shur'),
    ('Natalie Young'),
    ('Navot Ben Barak'),
    ('Neil F. Neimark'),
    ('Neta Rosner-Wachs'),
    ('Netanel Goldberg'),
    ('Nira Chen'),
    ('Noah Aronson'),
    ('Noah Diamondstein'),
    ('Noam Katz'),
    ('Or Zohar'),
    ('Piper Rose Mann'),
    ('Rachelle Nelson'),
    ('Rene Cohen'),
    ('Reuven Sirotkin'),
    ('Richard Silverman'),
    ('Rick Recht'),
    ('Rina Epstein'),
    ('Rob Aronson'),
    ('Robbie Solomon'),
    ('Robert Weinberg'),
    ('Robert Weiner'),
    ('Rosalie Will'),
    ('S. Halfi'),
    ('Sally Neff'),
    ('Salomon Sulzer'),
    ('Sam Blustin'),
    ('Sam Powers'),
    ('Samuel E. Goldfarb'),
    ('Shalom Altman'),
    ('Shani Ben-Or'),
    ('Shaul Yedidya Taub'),
    ('Shefa Gold'),
    ('Sheldon Low'),
    ('Shir Meira Feit'),
    ('Shlomo Carlebach'),
    ('Shlomo Halevi Alkabetz'),
    ('Shlomo Katz'),
    ('Sol Zim'),
    ('Stacey Zisook Robinson'),
    ('Stacy Beyer'),
    ('Steve Brodsky'),
    ('Steve Dropkin'),
    ('Steven Sher'),
    ('Steven Wynbrandt'),
    ('Suki Berry'),
    ('Traditional'),
    ('Tzvika Pik'),
    ('Wally Schachet-Briskin'),
    ('William Sharlin'),
    ('Yehuda Halevi'),
    ('Yishai Holander'),
    ('Yoel Sykes'),
    ('Yonatan Niv'),
    ('Yosef Aisenstark'),
    ('Yosef Goldman'),
    ('Yoshi Zweiback'),
    ('Zach Powers')
  ) v(name)
  where not exists (select 1 from public.people p where p.name = v.name);

  insert into public.artists (name)
  select v.name from (values
    ('72 Camerata of Highland Park Senior High School'),
    ('ACC Cantors Choir'),
    ('Aaron Bensoussan'),
    ('Alan Goodis'),
    ('Allan Naplan'),
    ('Andy Statman'),
    ('Aviva Chernick'),
    ('Becky Mann'),
    ('Benjie Ellen Schiller'),
    ('Beth Schafer'),
    ('Charlie Kramer'),
    ('Craig Taubman'),
    ('Dan Nichols and E18hteen'),
    ('Dan Nichols and Eighteen'),
    ('Danny Maseng'),
    ('Debbie Friedman'),
    ('Don Croll'),
    ('Double Chai'),
    ('Elana Arian'),
    ('Faryn Kates Rudnick'),
    ('Feliza & Or Zohar'),
    ('Hannah Gundersheim'),
    ('Jacob Spike Kraus'),
    ('Jeff Klepper'),
    ('Jordan Franzel'),
    ('Josh Nelson'),
    ('Josh Nelson Project'),
    ('Judith Silver'),
    ('Julie Silver'),
    ('Kol B''Seder'),
    ('Lisa Levine'),
    ('Lucy Greenbaum'),
    ('Mark Lipson'),
    ('Michel Twerski'),
    ('Michelle Citrin'),
    ('Milton Vann'),
    ('Moshe Rothblum'),
    ('NFTY'),
    ('Nava Tehila'),
    ('Noah Aronson'),
    ('Noam Katz'),
    ('Orit Perlman'),
    ('Peter and Ellen Allard'),
    ('Pink Martini'),
    ('Richard Silverman'),
    ('Rick Recht'),
    ('Rosalie Will'),
    ('Safam'),
    ('Sally Neff'),
    ('Samantha Sheran'),
    ('Shir Hadash'),
    ('Shira Ginsburg'),
    ('Shlomo Carlebach'),
    ('Shlomo Katz'),
    ('Sol Zim'),
    ('Stacy Beyer'),
    ('Steve Dropkin'),
    ('TMP Ensemble'),
    ('Tzvika Pik'),
    ('Yosef Goldman')
  ) v(name)
  where not exists (select 1 from public.artists a where a.name = v.name);

  insert into public.texts (id, title, slug, kind, first_line, year, year_precision, notes) values
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'Shabbat Candle Blessing', 'x', 'liturgy', 'Baruch atah Adonai Eloheinu melech ha''olam', null, 'exact', 'The blessing said over the Shabbat candles at home on Friday before sunset, the act that begins Shabbat for the household. Lighting a lamp for Shabbat is already assumed in the Mishnah (Shabbat 2:6–7). Because saying the blessing would itself begin Shabbat, the custom is to light first, cover the eyes, say the words, then look at the flames.'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'Kiddush for Shabbat Evening', 'x', 'liturgy', 'Vay''hi erev vay''hi voker yom hashishi', null, 'exact', 'The blessing over wine that sanctifies Shabbat at the start of the Friday night meal. It opens with Genesis 2:1–3, the account of God resting on the seventh day, then blesses the wine and the day itself. The Talmud (Pesachim 106a) reads the commandment to remember the Sabbath day as an instruction to proclaim its holiness over wine.'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'Bo''i Kallah', 'x', 'poem', 'Bo''i v''shalom ateret ba''lah', 1540, 'circa', 'The last stanza of “Lecha Dodi,” the hymn Shlomo Halevi Alkabetz wrote in Safed around 1540 to welcome Shabbat as a bride. While it is sung the congregation stands and turns toward the door or the west to greet the arriving Shabbat, bowing at “Come, O bride.” It falls outside the acrostic of the first eight stanzas, which spells the author''s name.'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'Dodi Li', 'x', 'scripture', 'Dodi li va''ani lo haro''eh bashoshanim', null, 'exact', 'Lines from the Song of Songs gathered into one lyric: “My beloved is mine and I am his” (2:16), with phrases from 3:6, 4:9 and 4:16. Israeli songwriters set this mosaic in the mid-20th century for weddings and folk dancing, and many communities read the whole Song of Songs on Friday afternoon before Kabbalat Shabbat.'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'Ki Eshmerah Shabbat', 'x', 'poem', 'Ki eshm''rah Shabbat El yishm''reini', null, 'exact', 'A Shabbat table hymn by Abraham ibn Ezra, the 12th-century Spanish poet and Bible commentator, whose first name is spelled by the opening letters of its five stanzas. Its refrain calls Shabbat a sign between God and the singer forever, and its verses list what the day sets aside: business, travel, ordinary talk and fasting, except on Yom Kippur.'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'Eleh Chamdah Libi', 'x', 'poem', 'Vatik yehemu na rachamecha', null, 'exact', 'The third stanza of “Yedid Nefesh,” the love poem to God attributed to Elazar Azikri of 16th-century Safed and printed in his Sefer Charedim in 1601. Beginning “Vatik,” it asks the Ancient One to have mercy on a beloved child who has long yearned to see God''s glory, and ends with the line that names this setting: “These my heart has desired.”'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'Lechu Neranenah', 'x', 'scripture', 'L''chu n''ran''nah l''Adonai', null, 'exact', 'The opening verses of Psalm 95, a call to sing and shout for joy to God, the Rock of our salvation. Psalm 95 begins Kabbalat Shabbat on Friday evening; it is the first of six psalms (95–99 and 29) that My Jewish Learning describes as corresponding to the six days of creation, before “Lecha Dodi” welcomes Shabbat itself.'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'Nekadmah Fanav', 'x', 'scripture', 'N''kad''mah fanav b''todah', null, 'exact', 'The second verse of Psalm 95, the psalm that opens Kabbalat Shabbat on Friday evening: “Let us come before His presence with thanksgiving, let us shout for joy to Him with songs.” Sung on its own, it works as a gathering call at the start of the service, inviting the congregation to come before God with song.'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'Shiru L''Adonai', 'x', 'scripture', 'Shiru l''Adonai shir chadash', null, 'exact', 'The opening of Psalm 96, the second psalm of Kabbalat Shabbat, calling all the earth to sing a new song to God and to tell of His wonders among the nations. Almost the same words open Psalm 98, and they reappear in 1 Chronicles 16, in the song David''s Levites sing when the ark is brought to Jerusalem.'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'Yismechu Hashamayim', 'x', 'scripture', 'Yism''chu hashamayim v''tageil ha''aretz', null, 'exact', 'Verse 11 of Psalm 96, sung in Kabbalat Shabbat on Friday evening: heavens, earth and sea rejoice before God, who comes to judge the world. The first letters of its first four Hebrew words, yod, he, vav and he, spell the four-letter name of God. The verse is part of Psalm 96''s picture of all creation joining the welcome.'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'Ya''aloz Sadai', 'x', 'scripture', 'Ya''aloz sadai v''chol asher bo', null, 'exact', 'Verse 12 of Psalm 96, part of Kabbalat Shabbat on Friday evening: the fields exult and all the trees of the forest sing for joy before God. Coming straight after the heavens, earth and sea of the verse before, it gives a voice to the land itself, which the psalm imagines joining in the welcome of God as judge and king.'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'Or Zarua', 'x', 'scripture', 'Or zarua latzadik', null, 'exact', 'Verses 11–12 of Psalm 97, the third psalm of Kabbalat Shabbat: “Light is sown for the righteous, and gladness for the upright in heart.” In Ashkenazi synagogues the first of the two verses is also chanted just before Kol Nidrei on the eve of Yom Kippur.'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'Hari''u', 'x', 'scripture', 'Hari''u l''Adonai kol ha''aretz', null, 'exact', 'Verses 4–5 of Psalm 98, the fourth psalm of Kabbalat Shabbat, calling all the earth to shout, break into song and play the harp for God. The psalm goes on to name trumpets and the shofar, and pictures the rivers clapping their hands, which makes it one of the most musical passages in the Psalms.'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'Zamru L''Adonai', 'x', 'scripture', 'Zam''ru l''Adonai b''chinor', null, 'exact', 'Verses 5–9 of Psalm 98, sung in Kabbalat Shabbat: harp, trumpets and shofar praise God the King, the sea roars, the rivers clap their hands and the mountains sing together before the coming judge. Psalms 95–99 all celebrate God''s kingship, the theme with which the Friday evening service opens before turning to Shabbat itself.'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'Romemu', 'x', 'scripture', 'Rom''mu Adonai Eloheinu v''hishtachavu l''har kodsho', null, 'exact', 'The last verse of Psalm 99, the fifth psalm of Kabbalat Shabbat: “Exalt the Lord our God and bow down at His holy mountain, for the Lord our God is holy.” It nearly repeats verse 5, which says to bow at His footstool, and the two verses are sung together as the Torah is carried to the reading desk.'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'Adonai Oz', 'x', 'scripture', 'Adonai oz l''amo yitein', null, 'exact', 'The closing verse of Psalm 29, the sixth psalm of Kabbalat Shabbat: “The Lord will give strength to His people; the Lord will bless His people with peace.” The psalm names the voice of God seven times before ending on this prayer for peace, and the verse also closes Birkat Hamazon, the blessing after meals.'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'Mizmor Shir L''Yom HaShabbat', 'x', 'scripture', 'Mizmor shir l''yom haShabbat', null, 'exact', 'Psalm 92, which its own heading assigns to the Sabbath day and which, the Mishnah records (Tamid 7:4), the Levites sang in the Temple on Shabbat. In Kabbalat Shabbat it follows “Lecha Dodi” and marks the moment many congregations treat Shabbat as accepted; it is said again in the Shabbat morning service.'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'Tov L''hodot', 'x', 'scripture', 'Tov l''hodot l''Adonai', null, 'exact', 'Verses 2–3 of Psalm 92, the psalm for the Sabbath day sung in Kabbalat Shabbat and again on Shabbat morning: “It is good to give thanks to the Lord and to sing to Your name, Most High,” declaring God''s kindness in the morning and faithfulness in the nights. The pairing of morning and night suits its place in the evening service.'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'Ma Gadlu', 'x', 'scripture', 'Mah gadlu ma''asecha Adonai', null, 'exact', 'Verses 6–7 of Psalm 92, the Sabbath psalm of Kabbalat Shabbat: “How great are Your works, O Lord; Your thoughts are very deep,” followed by the remark that a boor cannot know this, nor a fool understand it. A similar cry of wonder, “Mah rabu ma''asecha,” opens Psalm 104:24.'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'Tzadik Katamar', 'x', 'scripture', 'Tzadik katamar yifrach', null, 'exact', 'The closing verses of Psalm 92, the Sabbath psalm said in Kabbalat Shabbat and on Shabbat morning: the righteous flourish like a palm tree and grow like a cedar in Lebanon, planted in God''s house and still bearing fruit in old age, to declare that God is upright.'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'Adonai Malach', 'x', 'scripture', 'Adonai malach gei''ut laveish laveish Adonai oz hitazar', null, 'exact', 'Psalm 93, the short psalm that follows Psalm 92 in Kabbalat Shabbat, proclaiming God as King robed in majesty above the roaring floods. The Mishnah (Tamid 7:4) lists it as the psalm the Levites sang in the Temple on Friday, the sixth day, and it remains the psalm of the day in the Friday morning service.'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'Mikolot Mayim Rabim', 'x', 'scripture', 'Mikolot mayim rabim adirim mishb''rei yam', null, 'exact', 'Verse 4 of Psalm 93, said in Kabbalat Shabbat right after the psalm for the Sabbath day: “Above the voices of many waters, the mighty breakers of the sea, the Lord on high is mighty.” Psalm 93 is also the Friday psalm in the Levites'' weekly cycle that the Mishnah records (Tamid 7:4).'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'Lamdeini', 'x', 'poem', 'Lamdeini Elohai bareich v''hitpaleil', 1954, 'circa', 'The third of Leah Goldberg''s three “Songs of the End of the Road,” first published in 1954 in Davar HaPoelet, a prayer asking God to teach the speaker to bless and pray over the secret of a withered leaf and the glow of ripe fruit. Israeli composers have set the modern Hebrew poem, and it is sung in some congregations on Friday evening.'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'Barchu', 'x', 'liturgy', 'Bar''chu et Adonai ham''vorach', null, 'exact', 'The leader''s call to prayer that opens the formal evening service, answered by the congregation with a line of blessing. It is said only with a minyan, before the blessings of the Shema at evening and morning services and before each reading from the Torah. The leader bows at the first word, and the congregation bows as it answers.'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'Ma''ariv Aravim', 'x', 'liturgy', 'Baruch atah Adonai Eloheinu melech ha''olam asher bidvaro ma''ariv aravim', null, 'exact', 'The first blessing before the Shema in the evening service, praising God who brings on the evening, rolls light away before darkness and sets the stars in their watches. It is the evening partner of the morning blessing for light, “Yotzer Or”. The Mishnah fixes two blessings before the Shema at night and two after, and this one opens the set.'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'Ahavat Olam', 'x', 'liturgy', 'Ahavat olam beit Yisrael amcha ahavta', null, 'exact', 'The second blessing before the Shema in the evening service, thanking God for the love shown in giving Israel the Torah and promising to study it lying down and rising up. The Talmud records a debate over whether this blessing should open “Ahavah rabbah” or “Ahavat olam”; Ashkenazi custom settled it by saying the first in the morning and this one at night.'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'Shema', 'x', 'scripture', 'Sh''ma Yisrael Adonai Eloheinu Adonai echad', null, 'exact', 'The opening verse of the Shema, Deuteronomy 6:4, declaring that God is one, with the line “Baruch shem k''vod malchuto” that follows it. It stands at the center of the evening and morning services and is said again at bedtime. The second line was originally a congregational response, not part of the verse, so it is said in an undertone.'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'V''ahavta', 'x', 'scripture', 'V''ahavta et Adonai Elohecha', null, 'exact', 'The verses that follow the Shema''s opening line, Deuteronomy 6:5–9, commanding love of God with all one''s heart, soul and might and the teaching of these words to one''s children. They form the first paragraph of the Shema at the evening and morning services. The same verses are written on the parchment inside a mezuzah and in tefillin.'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'Emet Ve''emunah', 'x', 'liturgy', 'Emet ve''emunah kol zot v''kayam aleinu', null, 'exact', 'The first blessing after the Shema in the evening service, affirming that all just said is true and recalling the Exodus and the crossing of the Sea of Reeds, building to “Mi Chamocha”. The Talmud requires the morning form to open “Emet v''yatziv” and the evening form “Emet ve''emunah”, citing Psalm 92: God''s kindness in the morning and faithfulness at night.'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'Mi Chamocha', 'x', 'scripture', 'Mi chamocha ba''eilim Adonai', null, 'exact', 'Verses from the Song at the Sea, which Moses and Israel sang after crossing the Sea of Reeds (Exodus 15:11 and 15:18), set within the blessing that follows the Shema. It is sung at evening and morning services, followed by a line from Jeremiah 31 and the closing blessing “ga''al Yisrael”, praising God who redeemed Israel.'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'Hashkiveinu', 'x', 'liturgy', 'Hashkiveinu Adonai Eloheinu l''shalom', null, 'exact', 'The second blessing after the Shema in the evening service, asking God to let us lie down in peace and rise again to life. On weekdays it ends “shomer amo Yisrael la''ad”; on Shabbat and festivals the ending becomes “haporeis sukat shalom”, spreading a shelter of peace over Israel and Jerusalem. The Talmud treats it as an extension of the blessing of redemption.'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'V''shamru', 'x', 'scripture', 'V''sham''ru v''nei Yisrael et haShabbat', null, 'exact', 'Two verses from Exodus 31:16–17 calling Shabbat a sign between God and Israel for all generations and recalling that God rested on the seventh day. In the Ashkenazi Friday evening service they are said after Hashkiveinu, just before the Amidah, and the same verses return in the Shabbat morning Amidah.'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'Yismechu B''malchutcha', 'x', 'liturgy', 'Yism''chu v''malchut''cha shomrei Shabbat v''kor''ei oneg', null, 'exact', 'A passage from the middle blessing of the Shabbat Amidah: those who keep Shabbat and call it a delight rejoice in God''s kingship. Ashkenazi siddurim place it in the Musaf service, while Nusach Sefard says it at every Shabbat Amidah, Friday evening included. Its last lines call the seventh day “chemdat yamim”, the most desirable of days, a remembrance of creation.'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'Adonai S''fatai', 'x', 'scripture', 'Adonai s''fatai tiftach', null, 'exact', 'A verse from Psalm 51 said quietly just before the Amidah, asking God to open the lips of the one about to pray. The Talmud credits Rabbi Yochanan with saying it before every Amidah and treats it as part of the prayer itself, so it does not count as an interruption between the blessings of the Shema and the Amidah.'),
    ('fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'Avot V''imahot', 'x', 'liturgy', 'Baruch atah Adonai Eloheinu v''Elohei avoteinu', null, 'exact', 'The first blessing of the Amidah, praising the God of Abraham, Isaac and Jacob, who remembers the kindness of the ancestors. Reform and some Conservative siddurim add the matriarchs Sarah, Rebecca, Rachel and Leah, which gives the blessing the name “Avot v''Imahot”, and the Reform form closes “magein Avraham v''ezrat Sarah”. It opens every Amidah.'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'Gevurot', 'x', 'liturgy', 'Atah gibor l''olam Adonai', null, 'exact', 'The second blessing of the Amidah, praising God''s power to sustain the living, support the fallen, heal the sick, free captives and raise the dead. From Shemini Atzeret to Passover a line for wind and rain is added. Reform siddurim replace “m''chayeh hameitim”, who revives the dead, with “m''chayeh hakol”, who gives life to all.'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'Atah Kadosh', 'x', 'liturgy', 'Atah kadosh v''shimcha kadosh', null, 'exact', 'The third blessing of the Amidah, declaring God and God''s name holy. In the silent Amidah and at the evening service it is said in this short form; when the leader repeats the morning and afternoon Amidah it grows into the Kedushah, sung responsively. Between Rosh Hashanah and Yom Kippur its ending becomes “hamelech hakadosh”, the holy King.'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'Yah Ana Emtza''acha', 'x', 'poem', 'Yah, anah emtza''echa', null, 'exact', 'A liturgical poem by Yehuda Halevi asking where God can be found, when God''s place is high and hidden yet God''s glory fills the world. The first letters of its stanzas spell the poet''s name, Yehudah. Hebrew Wikisource files it as an ofan and a selichah, and the Yemenite rite keeps it; Reform services sing its opening lines in the Friday evening Amidah section.'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'Retzeih', 'x', 'liturgy', 'R''tzeih Adonai Eloheinu b''amcha Yisrael uvit''filatam', null, 'exact', 'The first of the three closing blessings of the Amidah, asking God to accept Israel''s prayer and to return the divine presence to Zion. The Mishnah lists an “Avodah” blessing among those the priests said in the Temple, and this prayer keeps its name. Conservative siddurim keep the plea for the Temple but drop the request to restore its offerings.'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'Modim Anachnu Lach', 'x', 'liturgy', 'Modim anachnu lach', null, 'exact', 'The thanksgiving blessing near the end of the Amidah, thanking God for life, for souls in God''s keeping and for the daily miracles of evening, morning and noon. Worshippers bow at its opening words and again at its closing blessing. When the leader repeats the Amidah aloud, the congregation says its own quieter version, “Modim d''Rabbanan”.'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'Lo Yisa Goy', 'x', 'scripture', 'Lo yisa goy el goy cherev', null, 'exact', 'The end of Isaiah 2:4, the prophet''s vision of nations beating their swords into plowshares: nation shall not lift up sword against nation, nor learn war any more. Micah 4:3 repeats the verse almost word for word. It is not part of the fixed liturgy, but its closing words are sung as a song of peace, often near the prayers for peace that end the Amidah.'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'Elohai N''tzor', 'x', 'liturgy', 'Elohai n''tzor l''shoni meira', null, 'exact', 'The private meditation said at the end of the Amidah, asking God to guard the tongue from evil and the lips from deceit. The Talmud records it as the prayer with which the sage Mar son of Ravina closed his own prayers, which is why it speaks in the first person. It ends with Psalm 60:7 and leads into “Yihyu l''ratzon” and “Oseh shalom”.'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'Yihyu L''ratzon', 'x', 'scripture', 'Yihyu l''ratzon imrei fi v''hegyon libi l''fanecha', null, 'exact', 'The last verse of Psalm 19, asking that the words of the mouth and the meditation of the heart be acceptable to God. It is said at the close of the Amidah, before “Oseh shalom”. The Talmud explains the placement: David wrote the verse after what it counts as eighteen psalms, so the sages set it after the Amidah''s eighteen blessings.'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'Mi Shebeirach', 'x', 'liturgy', 'Mi shebeirach avoteinu Avraham Yitzchak v''Ya''akov', null, 'exact', 'The prayer for the sick said during the Torah reading, asking the God who blessed the patriarchs to send complete healing of body and spirit; it names the sick person by their mother''s name. Mi Shebeirach blessings date to the 10th or 11th century. Debbie Friedman and Drorah Setel''s 1987 Hebrew and English version, written in the AIDS years, became the best-known setting in liberal synagogues.'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'El Na Refa Na La', 'x', 'scripture', 'El na r''fa na lah', null, 'exact', 'Moses'' five-word prayer for his sister Miriam when she was struck with a skin disease, from Numbers 12:13: “God, please, heal her, please.” Rashi, following the Sifrei, reads its pleading “na” as a lesson in asking: begin with a few words of entreaty, then make the request. Liberal congregations sing it as a prayer for healing.'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Aleinu', 'x', 'liturgy', 'Aleinu l''shabei''ach la''adon hakol', null, 'exact', 'The prayer that closes nearly every Jewish service, praising God as creator and hoping for the day when God will be one and God''s name one. It began in the Rosh Hashanah Musaf, where the third-century sage Rav placed it before the Kingship verses, and the Machzor Vitry already has it at the end of the daily morning service in the early 12th century.'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'Ein Keloheinu', 'x', 'liturgy', 'Ein keloheinu', null, 'exact', 'A hymn of five verses, each naming God as our God, our Master, our King and our Savior. Ashkenazim outside Israel sing it near the end of the Shabbat and festival Musaf service; Sephardim say it every day. The first letters of its first three verses spell “amen”, followed by “baruch” and “atah”, a pattern the 14th-century commentator Abudraham pointed out.')
  on conflict (id) do nothing;

  update public.texts set first_line = coalesce(first_line, 'Hinei ma tov u''ma na''im'), notes = coalesce(nullif(notes, ''), 'The opening verse of Psalm 133, a short Song of Ascents about the good of people living together in unity. Sung on its own, the verse is used to open gatherings and Shabbat evening services, and it has dozens of melodies, from Israeli folk dance tunes to synagogue and camp settings.') where id = '5fd5472a-135d-4c27-b670-3a996eceee46';
  update public.texts set first_line = coalesce(first_line, 'Yedid nefesh, Av harachaman'), notes = coalesce(nullif(notes, ''), 'A kabbalistic love poem to God, attributed to Elazar Azikri of Safed and first printed in his Sefer Charedim (Venice, 1601). The first letters of its four stanzas spell the four-letter name of God. Many sing it on Friday afternoon before Kabbalat Shabbat begins, and again at the third Shabbat meal late on Saturday.') where id = '94d68f99-5253-40da-96a7-e52394a3a033';
  update public.texts set first_line = coalesce(first_line, 'L''chah dodi likrat kallah, p''nei Shabbat n''kab''lah'), notes = coalesce(nullif(notes, ''), 'A hymn by the Safed kabbalist Shlomo Halevi Alkabetz, written around 1540, that welcomes Shabbat as a bride and queen. The first letters of its first eight stanzas spell his name, and its refrain borrows “Come, my beloved” from the Song of Songs. It is sung at the heart of Kabbalat Shabbat, with the congregation turning to the door for the last stanza.') where id = '212d4917-2adc-47d4-9fc4-38fbdd11896c';
  update public.texts set first_line = coalesce(first_line, 'Shalom aleichem malachei hashareit malachei elyon'), notes = coalesce(nullif(notes, ''), 'A Friday night song welcoming the angels who, according to a Talmudic teaching (Shabbat 119b), accompany each person home from synagogue on Shabbat eve. It comes from the kabbalists of Safed in the late 16th or early 17th century and is sung at the table before “Eshet Chayil” and Kiddush, often with each stanza repeated three times.') where id = '059af035-92c9-43f7-b9aa-daabf97d8601';
  update public.texts set first_line = coalesce(first_line, 'Shalom rav al Yisrael amcha tasim l''olam'), notes = coalesce(nullif(notes, ''), 'The closing blessing of the Amidah at the evening and afternoon services in the Ashkenazi rite, asking God to grant abundant peace to Israel at every time and hour. The morning Amidah uses “Sim Shalom” instead, and the Sephardi and Hasidic rites say “Sim Shalom” at every service. Many Reform congregations sing it on Friday night to the 1974 melody by Jeff Klepper and Dan Freelander.') where id = 'db591fb4-107f-4805-a782-db4782346dad';
  update public.texts set first_line = coalesce(first_line, 'Oseh shalom bimromav'), notes = coalesce(nullif(notes, ''), 'The closing line of the Amidah and of the full and mourner''s Kaddish, asking that God, who makes peace in the heavens, make peace for us and for all Israel. It echoes Job 25:2. At the end of the Amidah it is said while taking three steps back and bowing to the left, to the right and forward.') where id = '5e515c7c-8656-4e2e-8b01-411f08ba0551';
  update public.texts set first_line = coalesce(first_line, 'Adon olam asher malach'), notes = coalesce(nullif(notes, ''), 'A rhymed hymn on God''s eternal rule that ends by entrusting spirit and body to God in sleep and on waking. Many congregations sing it at the close of Shabbat and festival services, and the German rite says it at the start of each morning service. Seligman Baer thought it was meant as a bedtime prayer; the attribution to Solomon ibn Gabirol has no firm evidence.') where id = 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa';

  insert into public.text_titles (text_id, title, kind)
  select v.text_id::uuid, v.title, 'alternate' from (values
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'הדלקת נרות שבת'),
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'Candle Blessing'),
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'Hadlakat Nerot'),
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'Blessing over the Shabbat Candles'),
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'Shabbat Candle Lighting'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'קידוש לליל שבת'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'Kiddush'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'Friday Night Kiddush'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'Vay''chulu'),
    ('5fd5472a-135d-4c27-b670-3a996eceee46', 'הנה מה טוב'),
    ('5fd5472a-135d-4c27-b670-3a996eceee46', 'Hineih Mah Tov'),
    ('5fd5472a-135d-4c27-b670-3a996eceee46', 'Hineh Mah Tov'),
    ('5fd5472a-135d-4c27-b670-3a996eceee46', 'How good and pleasant'),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'ידיד נפש'),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'Y''did Nefesh'),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'Beloved of the Soul'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'בואי כלה'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'Bo-i Chalah'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'Bo''i Chalah'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'Bo''i V''shalom'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'Come, O Bride'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'דודי לי'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'My Beloved Is Mine'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'Dodi Li Va''ani Lo'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'כי אשמרה שבת'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'Ki Eshm''rah Shabbat'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'Ki Eshmera'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'Ki Eshm''ra Shabbat'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'If I Keep the Sabbath'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'אלה חמדה לבי'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'Eileh Chamdah Libi'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'Vatik'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'Ele Chamda Libi'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'לכו נרננה'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'L''chu N''ran''nah'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'Lechu Nerannenah'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'O Come, Let Us Sing'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'נקדמה פניו'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'N''kadmah Fanav'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'Let Us Come Before Him'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'שירו לה'''),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'Shiru LaAdonai'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'Shir Chadash'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'Sing unto the Lord a New Song'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'ישמחו השמים'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'Yism''chu HaShamayim'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'Let the Heavens Be Glad'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'יעלז שדי'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'Yaaloz Sadai'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'Ya''aloz Sadai V''chol Asher Bo'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'Let the Field Exult'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'אור זרע'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'Or Zarua LaTzadik'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'Light Is Sown'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'הריעו'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'Hari-u'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'Hari''u L''Adonai Kol Ha''aretz'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'Shout unto the Lord'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'זמרו לה'''),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'Zam''ru L''Adonai'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'Zam''ru L''Adoshem'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'Sing Praises unto the Lord'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'רוממו'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'Rom''mu'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'Romemu Adonai Eloheinu'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'Exalt the Lord Our God'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'ה'' עז לעמו יתן'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'Adonai Oz L''amo Yitein'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'The Lord Will Give Strength'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'לכה דודי'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'L''chah Dodi'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'Lekhah Dodi'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'L''cha Dodi'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'Come, My Beloved'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'מזמור שיר ליום השבת'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'Mizmor Shir'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'Psalm 92'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'A Psalm, a Song for the Sabbath Day'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'טוב להודות'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'Tov L''hodot LaAdonai'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'It Is Good to Give Thanks'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'מה גדלו'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'Mah Gadlu'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'Mah Gadlu Ma''asecha'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'How Great Are Your Works'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'צדיק כתמר'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'Tzaddik Katamar'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'The Righteous Shall Flourish like the Palm Tree'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'ה'' מלך גאות לבש'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'Adonai Malach Gei''ut Laveish'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'Psalm 93'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'The Lord Reigns'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'מקלות מים רבים'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'Mikolot Mayim Rabim Adirim'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'Above the Voices of Many Waters'),
    ('059af035-92c9-43f7-b9aa-daabf97d8601', 'שלום עליכם'),
    ('059af035-92c9-43f7-b9aa-daabf97d8601', 'Shalom Aleikhem'),
    ('059af035-92c9-43f7-b9aa-daabf97d8601', 'Sholom Aleichem'),
    ('059af035-92c9-43f7-b9aa-daabf97d8601', 'Peace Be upon You'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'למדני'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'Lamdeini Elohai'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'Lamdeni'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'Teach Me, My God'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'Tefilah'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'בָּרְכוּ'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'Bar''chu'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'Barechu'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'Barekhu'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'מַעֲרִיב עֲרָבִים'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'Maariv Aravim'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'Hama''ariv Aravim'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'אַהֲבַת עוֹלָם'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'Ahavas Olam'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'Ahavat Olam Beit Yisrael'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'שְׁמַע יִשְׂרָאֵל'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'Sh''ma'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'Shema Yisrael'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'Sh''ma Yisrael'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'Hear, O Israel'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'וְאָהַבְתָּ'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'Ve''ahavta'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'Veahavta'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'You Shall Love'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'אֱמֶת וֶאֱמוּנָה'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'Emet'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'Emet V''emunah'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'Emes Ve''emunah'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'מִי כָמֹכָה'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'Mi Chamochah'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'Mi Kamocha'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'Who Is Like You'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'הַשְׁכִּיבֵנוּ'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'Hashkivenu'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'Ufros Aleinu'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'HaPoreis Sukat Shalom'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'וְשָׁמְרוּ'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'V''sham''ru'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'Veshamru'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'Ve''shamru'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'יִשְׂמְחוּ בְמַלְכוּתְךָ'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'Yism''chu V''mal''chut''cha'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'Yismechu'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'Yism''chu'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'אֲדֹנָי שְׂפָתַי תִּפְתָּח'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'Adonai Sefatai'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'Adonai S''fatai Tiftach'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'O Lord, Open My Lips'),
    ('fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'אָבוֹת וְאִמָּהוֹת'),
    ('fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'Avot'),
    ('fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'Avot Ve''imahot'),
    ('fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'Avos'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'גְּבוּרוֹת'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'G''vurot'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'Atah Gibor'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'אַתָּה קָדוֹשׁ'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'Kedushat Hashem'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'Atta Kadosh'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'יָהּ אָנָה אֶמְצָאֶךָּ'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'Yah Anah Emtzaacha'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'Yah Ana Emtsa''eka'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'Lord, Where Shall I Find You'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'רְצֵה'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'R''tzeih'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'Retzei'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'R''tzei'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'Avodah'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'מוֹדִים אֲנַחְנוּ לָךְ'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'Modim'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'Hoda''ah'),
    ('db591fb4-107f-4805-a782-db4782346dad', 'שָׁלוֹם רָב'),
    ('db591fb4-107f-4805-a782-db4782346dad', 'Shalom Rav Al Yisrael'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'לֹא־יִשָּׂא גוֹי'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'Lo Yisa Goi'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'Nation Shall Not Lift Up Sword'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'אֱלֹהַי נְצוֹר'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'Elohai, N''tzor'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'Elohai Netzor'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'Elohai N''tzor L''shoni'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'יִהְיוּ לְרָצוֹן'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'Yih''yu L''ratzon'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'Yihiyu L''ratzon'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'May the Words of My Mouth'),
    ('5e515c7c-8656-4e2e-8b01-411f08ba0551', 'עֹשֶׂה שָׁלוֹם'),
    ('5e515c7c-8656-4e2e-8b01-411f08ba0551', 'Oseh Shalom Bimromav'),
    ('5e515c7c-8656-4e2e-8b01-411f08ba0551', 'Ose Shalom'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'מִי שֶׁבֵּרַךְ'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'Mi Sheberach'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'Mi Shebeirach Avoteinu'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'Prayer for Healing'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'אֵל נָא רְפָא נָא לָהּ'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'Eil Na R''fa Na Lah'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'El Na Refa Na Lah'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'Heal Her Now'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'עָלֵינוּ'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Aleinu L''shabei-ach'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Aleinu L''shabei''ach'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Alenu'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Vaanachnu'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Shehu Noteh Shamayim'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'Bayom Hahu'),
    ('fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'אֲדוֹן עוֹלָם'),
    ('fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'Adon Olam Asher Malach'),
    ('fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'Lord of the World'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'אֵין כֵּאלֹהֵינוּ'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'Ein K''Eloheinu'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'Ein Kelohenu'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'Ein Kelohainu'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'There Is None Like Our God')
  ) v(text_id, title)
  on conflict (text_id, title) do nothing;

  insert into public.text_credits (text_id, person_id, role)
  select distinct v.text_id::uuid, p.id, v.role from (values
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'Elazar Azikri', 'author'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'Shlomo Halevi Alkabetz', 'author'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'Abraham ibn Ezra', 'author'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'Elazar Azikri', 'author'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'Shlomo Halevi Alkabetz', 'author'),
    ('1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'Leah Goldberg', 'author'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'Yehuda Halevi', 'author')
  ) v(text_id, name, role)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  where not exists (select 1 from public.text_credits c where c.text_id = v.text_id::uuid and c.person_id = p.id and c.role = v.role);

  insert into public.text_sources (text_id, corpus, book, chapter_start, verse_start, chapter_end, verse_end, relation, prayer_id)
  select v.text_id::uuid, v.corpus, v.book, v.cs, v.vs, v.ce, v.ve, v.relation, pr.id from (values
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shabbat'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'tanakh', 'Genesis', 1::int, 31::int, 2::int, 3::int, 'quoted', null),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shabbat-table'),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'tanakh', 'Song of Songs', 2::int, 16::int, null::int, null::int, 'quoted', null),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'tanakh', 'Song of Songs', 3::int, 6::int, null::int, null::int, 'quoted', null),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'tanakh', 'Song of Songs', 4::int, 9::int, null::int, null::int, 'quoted', null),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'tanakh', 'Song of Songs', 4::int, 16::int, null::int, null::int, 'quoted', null),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shabbat-table'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'tanakh', 'Psalms', 95::int, 1::int, null::int, 3::int, 'quoted', null),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'tanakh', 'Psalms', 95::int, 2::int, null::int, null::int, 'quoted', null),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'tanakh', 'Psalms', 96::int, 1::int, null::int, 4::int, 'quoted', null),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'tanakh', 'Psalms', 96::int, 11::int, null::int, null::int, 'quoted', null),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'tanakh', 'Psalms', 96::int, 12::int, null::int, null::int, 'quoted', null),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'tanakh', 'Psalms', 97::int, 11::int, null::int, 12::int, 'quoted', null),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'tanakh', 'Psalms', 98::int, 4::int, null::int, 5::int, 'quoted', null),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'tanakh', 'Psalms', 98::int, 5::int, null::int, 9::int, 'quoted', null),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'tanakh', 'Psalms', 99::int, 9::int, null::int, null::int, 'quoted', null),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'tanakh', 'Psalms', 29::int, 11::int, null::int, null::int, 'quoted', null),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'tanakh', 'Psalms', 92::int, 1::int, null::int, 16::int, 'quoted', null),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'tanakh', 'Psalms', 92::int, 2::int, null::int, 3::int, 'quoted', null),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'tanakh', 'Psalms', 92::int, 6::int, null::int, 7::int, 'quoted', null),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'tanakh', 'Psalms', 92::int, 13::int, null::int, 16::int, 'quoted', null),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'tanakh', 'Psalms', 93::int, 1::int, null::int, 5::int, 'quoted', null),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'tanakh', 'Psalms', 93::int, 4::int, null::int, null::int, 'quoted', null),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'kabbalat-shabbat'),
    ('059af035-92c9-43f7-b9aa-daabf97d8601', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shabbat-table'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'tanakh', 'Deuteronomy', 6::int, 4::int, null::int, null::int, 'quoted', null),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'tanakh', 'Deuteronomy', 6::int, 5::int, null::int, 9::int, 'quoted', null),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'tanakh', 'Exodus', 15::int, 11::int, null::int, null::int, 'quoted', null),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'tanakh', 'Exodus', 15::int, 18::int, null::int, null::int, 'quoted', null),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'tanakh', 'Jeremiah', 31::int, 11::int, null::int, null::int, 'quoted', null),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'tanakh', 'Exodus', 31::int, 16::int, null::int, 17::int, 'quoted', null),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'shema'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'tanakh', 'Psalms', 51::int, 17::int, null::int, null::int, 'quoted', null),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'tanakh', 'Isaiah', 2::int, 4::int, null::int, null::int, 'quoted', null),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'tanakh', 'Psalms', 60::int, 7::int, null::int, null::int, 'quoted', null),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'tanakh', 'Psalms', 19::int, 15::int, null::int, null::int, 'quoted', null),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'amidah'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'torah-service'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'tanakh', 'Numbers', 12::int, 13::int, null::int, null::int, 'quoted', null),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'tanakh', 'Deuteronomy', 4::int, 39::int, null::int, null::int, 'quoted', null),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'tanakh', 'Exodus', 15::int, 18::int, null::int, null::int, 'quoted', null),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'tanakh', 'Zechariah', 14::int, 9::int, null::int, null::int, 'quoted', null),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'aleinu'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'liturgy', null, null::int, null::int, null::int, null::int, 'quoted', 'concluding-hymns')
  ) v(text_id, corpus, book, cs, vs, ce, ve, relation, prayer)
  left join public.prayers pr on pr.slug = v.prayer
  where (v.book is not null or pr.id is not null)
    and not exists (select 1 from public.text_sources s where s.text_id = v.text_id::uuid and s.corpus = v.corpus
      and coalesce(s.book, '') = coalesce(v.book, '') and coalesce(s.chapter_start, 0) = coalesce(v.cs, 0)
      and coalesce(s.verse_start, 0) = coalesce(v.vs, 0) and s.prayer_id is not distinct from pr.id);

  insert into public.text_versions (text_id, kind, language, body, license, source, source_url) values
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'original', 'he', 'בָּרוּךְ אַתָּה יְהֹוָה
אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם
אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו
וְצִוָּנוּ
לְהַדְלִיק נֵר שֶׁל שַׁבָּת', 'cc_by', 'The Metsudah Siddur (1981), Shabbat Siddur Sefard Linear, via Sefaria', 'https://www.sefaria.org/Shabbat_Siddur_Sefard_Linear,_Candle_Lighting,_Candle_Lighting_for_Shabbos'),
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'translation', 'en', 'Blessed are You, Adonoy
our God, King of the Universe,
Who sanctified us with His commandments
and commanded us
to kindle the Shabbos light.', 'cc_by', 'The Metsudah Siddur (1981), Shabbat Siddur Sefard Linear, via Sefaria', 'https://www.sefaria.org/Shabbat_Siddur_Sefard_Linear,_Candle_Lighting,_Candle_Lighting_for_Shabbos'),
    ('5dc2976b-2615-56ba-8582-d292334e82f1', 'transliteration', 'he', 'Baruch atah Adonai
Eloheinu melech ha''olam
asher kid''shanu b''mitzvotav
v''tzivanu
l''hadlik ner shel Shabbat', 'singjam', null, null),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'original', 'he', 'וַיְהִי עֶרֶב וַיְהִי בֹקֶר
יוֹם הַשִּׁשִּׁי
וַיְכֻלּוּ הַשָּׁמַיִם וְהָאָרֶץ וְכָל־צְבָאָם
וַיְכַל אֱלֹהִים בַּיּוֹם הַשְּׁבִיעִי מְלַאכְתּוֹ אֲשֶׁר עָשָׂה
וַיִּשְׁבֹּת בַּיּוֹם הַשְּׁבִיעִי מִכָּל־מְלַאכְתּוֹ אֲשֶׁר עָשָׂה
וַיְבָרֶךְ אֱלֹהִים אֶת־יוֹם הַשְּׁבִיעִי וַיְקַדֵּשׁ אֹתוֹ
כִּי בוֹ שָׁבַת מִכָּל מְלַאכְתּוֹ אֲשֶׁר־בָּרָא אֱלֹהִים לַעֲשׂוֹת
סַבְרִי מָרָנָן וְרַבּוֹתַי
בָּרוּךְ אַתָּה יְהֹוָה אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם בּוֹרֵא פְּרִי הַגָּפֶן
בָּרוּךְ אַתָּה יְהוָה אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם
אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְרָצָה בָנוּ
וְשַׁבַּת קָדְשׁוֹ בְּאַהֲבָה וּבְרָצוֹן הִנְחִילָנוּ
זִכָּרוֹן לְמַעֲשֵׂה בְרֵאשִׁית
כִּי הוּא יוֹם תְּחִלָּה לְמִקְרָאֵי קֹדֶשׁ
זֵכֶר לִיצִיאַת מִצְרָיִם
כִּי בָנוּ בָחַרְתָּ וְאוֹתָנוּ קִדַּשְׁתָּ מִכָּל הָעַמִּים
וְשַׁבַּת קָדְשְׁךָ בְּאַהֲבָה וּבְרָצוֹן הִנְחַלְתָּנוּ
בָּרוּךְ אַתָּה יְהוָה מְקַדֵּשׁ הַשַּׁבָּת', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Shabbat_Evening,_Kiddush'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'translation', 'en', 'And evening came, then morning came:
the sixth day.
The heavens and the earth were completed and [so were] all their hosts.
And God completed, by the seventh day, His work which He had done;
and He abstained on the seventh day from all His work which He had done.
And God blessed the seventh day and sanctified it,
for on it He abstained from all His work which God had created to do.
Attention! our masters and our teachers:
Blessed are You, Adonoy our God, King of the Universe, Creator of the fruit of the vine.
Blessed are You, Adonoy our God, King of the Universe,
Who sanctified us with His commandments and was pleased with us.
And His holy Sabbath, with love and pleasure, He gave us for a heritage,
a commemoration of the work of creation.
For this day is the first of the days of holy convocations,
commemorating the exodus from Egypt.
For us have You chosen and us have You sanctified from among all the peoples.
And Your holy Sabbath with love and pleasure You gave us for a heritage.
Blessed are You, Adonoy, Sanctifier of the Sabbath.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Shabbat_Evening,_Kiddush'),
    ('ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'transliteration', 'he', 'Vay''hi erev vay''hi voker
yom hashishi
Vay''chulu hashamayim v''ha''aretz v''chol tz''va''am
Vay''chal Elohim bayom hash''vi''i m''lachto asher asah
vayishbot bayom hash''vi''i mikol m''lachto asher asah
Vay''varech Elohim et yom hash''vi''i vay''kadeish oto
ki vo shavat mikol m''lachto asher bara Elohim la''asot
Savri maranan v''rabotai
Baruch atah Adonai Eloheinu melech ha''olam borei p''ri hagafen
Baruch atah Adonai Eloheinu melech ha''olam
asher kid''shanu b''mitzvotav v''ratzah vanu
v''Shabbat kodsho b''ahavah uv''ratzon hinchilanu
zikaron l''ma''aseh v''reishit
ki hu yom t''chilah l''mikra''ei kodesh
zecher litzi''at Mitzrayim
ki vanu vacharta v''otanu kidashta mikol ha''amim
v''Shabbat kodsh''cha b''ahavah uv''ratzon hinchaltanu
Baruch atah Adonai m''kadeish haShabbat', 'singjam', null, null),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'original', 'he', 'יְדִיד נֶפֶשׁ אָב הָרַחֲמָן
מְשׁוֹךְ עַבְדְּךָ אֶל רְצוֹנֶךָ
יָרוּץ עַבְדְּךָ כְּמוֹ אַיָּל
יִשְׁתַּחֲוֶה אֶל מוּל הֲדָרֶךָ
יֶעֱרַב לוֹ יְדִידוֹתֶיךָ
מִנֹּפֶת צוּף וְכָל טָעַם

הָדוּר נָאֶה זִיו הָעוֹלָם
נַפְשִׁי חוֹלַת אַהֲבָתֶךָ
אָנָּא אֵל נָא רְפָא נָא לָהּ
בְּהַרְאוֹת לָהּ נֹעַם זִיוֶךָ
אָז תִּתְחַזֵּק וְתִתְרַפֵּא
וְהָיְתָה לָהּ שִׂמְחַת עוֹלָם

וָתִיק יֶהֱמוּ נָא רַחֲמֶיךָ
וְחוּסָה נָא עַל בֵּן אֲהוּבֶךָ
כִּי זֶה כַּמָּה נִכְסוֹף נִכְסַפְתִּי
לִרְאוֹת מְהֵרָה בְּתִפְאֶרֶת עֻזֶּךָ
אֵלֶּה חָמְדָה לִבִּי
וְחוּסָה נָא וְאַל תִּתְעַלֵּם

הִגָּלֶה נָּא וּפְרוֹס חֲבִיבִי
עָלַי אֶת סֻכַּת שְׁלוֹמֶךָ
תָּאִיר אֶרֶץ מִכְּבוֹדֶךָ
נָגִילָה וְנִשְׂמְחָה בָּךְ
מַהֵר אֶהֹב כִּי בָא מוֹעֵד
וְחָנֵּנוּ כִּימֵי עוֹלָם', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Yedid_Nefesh'),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'translation', 'en', 'Beloved of the soul, merciful Father,
draw Your servant to Your will.
[Then] Your servant will run like a deer;
he will bow before Your splendor.
To him, Your affections will be sweeter
than the drippings of the honeycomb and all [other pleasant] tastes.

Splendid, Beautiful, Radiance of the world,
my soul is lovesick for You.
I beseech You, Almighty, please, heal her
by showing her the pleasantness of Your radiance.
Then she will be strengthened and healed
and she will have everlasting joy.

Ancient One — let Your mercy be aroused,
and please have pity upon Your beloved child;
for it is long that I have yearned
to behold soon the glory of Your strength.
These my heart has desired,
please have pity and do not conceal Yourself.

Reveal Yourself, please and spread over me, my Beloved,
the shelter of Your peace,
let the earth be illuminated from Your glory,
we will exult and rejoice in You.
Hasten, show [us Your] love, for the time has come,
and be gracious unto us as in days of old.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Yedid_Nefesh'),
    ('94d68f99-5253-40da-96a7-e52394a3a033', 'transliteration', 'he', 'Y''did nefesh Av harachaman
m''shoch avd''cha el r''tzonecha
yarutz avd''cha k''mo ayal
yishtachaveh el mul hadarecha
ye''erav lo y''didotecha
minofet tzuf v''chol ta''am

Hadur na''eh ziv ha''olam
nafshi cholat ahavatecha
ana El na r''fa na lah
b''har''ot lah no''am zivecha
az titchazeik v''titrapei
v''hay''tah lah simchat olam

Vatik yehemu na rachamecha
v''chusah na al bein ahuvecha
ki zeh kamah nichsof nichsafti
lir''ot m''heirah b''tiferet uzecha
eileh chamdah libi
v''chusah na v''al tit''alam

Higaleh na ufros chavivi
alai et sukat sh''lomecha
ta''ir eretz mik''vodecha
nagilah v''nism''chah bach
maheir ehov ki va mo''eid
v''chaneinu kimei olam', 'singjam', null, null),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'original', 'he', 'בּוֹאִי בְשָׁלוֹם עֲטֶרֶת בַּעְלָהּ
גַּם בְּשִׂמְחָה וּבְצָהֳלָה
תּוֹךְ אֱמוּנֵי עַם סְגֻלָּה
בֹּאִי כַלָּה בֹּאִי כַלָּה
בֹּאִי כַלָּה שַׁבָּת מַלְכְּתָא', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria (Lecha Dodi, last stanza)', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Lekha_Dodi'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'translation', 'en', 'Come in peace, crown of her husband,
come rejoicing and with good cheer;
amidst the faithful of the treasured people.
Come Bride, come Bride,
come Bride, Shabbos Queen!', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria (Lecha Dodi, last stanza)', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Lekha_Dodi'),
    ('f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'transliteration', 'he', 'Bo''i v''shalom ateret ba''lah
gam b''simchah uv''tzoholah
toch emunei am s''gulah
bo''i chalah, bo''i chalah
bo''i chalah Shabbat malk''ta', 'singjam', null, null),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'original', 'he', 'דּוֹדִי לִי וַאֲנִי לוֹ הָרֹעֶה בַּשּׁוֹשַׁנִּים
מִי זֹאת עֹלָה מִן־הַמִּדְבָּר
מְקֻטֶּרֶת מוֹר וּלְבוֹנָה
לִבַּבְתִּנִי אֲחֹתִי כַלָּה
עוּרִי צָפוֹן וּבוֹאִי תֵימָן', 'public_domain', 'Song of Songs 2:16, 3:6, 4:9, 4:16 (excerpts), Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Song_of_Songs.2.16'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'translation', 'en', 'My beloved is mine, and I am his, That feedeth among the lilies.
Who is this that cometh up out of the wilderness
Perfumed with myrrh and frankincense,
Thou hast ravished my heart, my sister, my bride;
Awake, O north wind; And come, thou south;', 'public_domain', 'Song of Songs 2:16, 3:6, 4:9, 4:16 (excerpts), The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Song_of_Songs.2.16'),
    ('dc8a6319-24e9-543c-a724-b863ae7e308d', 'transliteration', 'he', 'Dodi li va''ani lo haro''eh bashoshanim
Mi zot olah min hamidbar
m''kuteret mor ul''vonah
Libavtini achoti chalah
Uri tzafon uvo''i teiman', 'singjam', null, null),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'original', 'he', 'כִּי אֶשְׁמְרָה שַׁבָּת אֵל יִשְׁמְרֵנִי
אוֹת הִיא לְעוֹלְמֵי עַד בֵּינוֹ וּבֵינִי

אָסוּר מְצֹא חֵפֶץ עֲשׂוֹת דְּרָכִים
גַּם מִלְּדַבֵּר בּוֹ דִּבְרֵי צְרָכִים
דִּבְרֵי סְחוֹרָה אַף דִבְרֵי מְלָכִים
אֶהְגֶּה בְּתוֹרַת אֵל וּתְחַכְּמֵנִי
אוֹת הִיא לְעוֹלְמֵי עַד בֵּינוֹ וּבֵינִי

בּוֹ אֶמְצְאָה תָמִיד נֹפֵשׁ לְנַפְשִׁי
הִנֵּה לְדוֹר רִאשׁוֹן נָתַן קְדוֹשִׁי
מוֹפֵת בְּתֵת לֶחֶם מִשְׁנֶה בַשִּׁשִּׁי
כָּכָה בְּכָל שִׁשִּׁי יַכְפִּיל מְזוֹנִי
אוֹת הִיא לְעוֹלְמֵי עַד בֵּינוֹ וּבֵינִי

רָשַׁם בְּדַת הָאֵל חוֹק אֶל סְגָנָיו
בּוֹ לַעֲרוֹךְ לֶחֶם פָּנִים לְפָנָיו
עַל כֵּן לְהִתְעַנּוֹת בּוֹ עַל פִּי נְבוֹנָיו
אָסוּר לְבַד מִיּוֹם כִּפּוּר עֲוֹנִי
אוֹת הִיא לְעוֹלְמֵי עַד בֵּינוֹ וּבֵינִי

הוּא יוֹם מְכֻבָּד הוּא יוֹם תַּעֲנוּגִים
לֶחֶם וְיַיִן טוֹב בָּשָׂר וְדָגִים
הַמִתְאַבְּלִים בּוֹ אָחוֹר נְסוֹגִים
כִּי יוֹם שְׂמָחוֹת הוּא וּתְשַׂמְּחֵנִי
אוֹת הִיא לְעוֹלְמֵי עַד בֵּינוֹ וּבֵינִי

מֵחֵל מְלָאכָה בּוֹ סוֹפוֹ לְהַכְרִית
עַל כֵּן אֲכַבֵּס בּוֹ לִבִּי כְּבוֹרִית
וְאֶתְפַּלְּלָה אֶל אֵל עַרְבִית וְשַׁחֲרִית
מוּסַף וְגַם מִנְחָה הוּא יַעֲנֵנִי
אוֹת הִיא לְעוֹלְמֵי עַד בֵּינוֹ וּבֵינִי', 'cc_by', 'The Metsudah Siddur (1981), Shabbat Siddur Sefard Linear, via Sefaria', 'https://www.sefaria.org/Shabbat_Siddur_Sefard_Linear,_Songs_for_Shabbos_Morning,_Yom_Zeh_Mechubod.48-54'),
    ('dca23fc6-7477-552e-a181-d5b34a806a7a', 'transliteration', 'he', 'Ki eshm''rah Shabbat El yishm''reini
ot hi l''ol''mei ad beino uveini

Asur m''tzo cheifetz asot d''rachim
gam mil''dabeir bo divrei tz''rachim
divrei s''chorah af divrei m''lachim
ehgeh b''torat El ut''chakmeini
ot hi l''ol''mei ad beino uveini

Bo emtz''ah tamid nofeish l''nafshi
hinei l''dor rishon natan k''doshi
mofeit b''teit lechem mishneh bashishi
kachah b''chol shishi yachpil m''zoni
ot hi l''ol''mei ad beino uveini

Rasham b''dat ha''El chok el s''ganav
bo la''aroch lechem panim l''fanav
al kein l''hit''anot bo al pi n''vonav
asur l''vad miyom kippur avoni
ot hi l''ol''mei ad beino uveini

Hu yom m''chubad hu yom ta''anugim
lechem v''yayin tov basar v''dagim
hamit''ab''lim bo achor n''sogim
ki yom s''machot hu ut''sam''cheini
ot hi l''ol''mei ad beino uveini

Meichel m''lachah bo sofo l''hachrit
al kein achabeis bo libi k''vorit
v''etpal''lah el El arvit v''shacharit
musaf v''gam minchah hu ya''aneini
ot hi l''ol''mei ad beino uveini', 'singjam', null, null),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'original', 'he', 'וָתִיק יֶהֱמוּ נָא רַחֲמֶיךָ
וְחוּסָה נָא עַל בֵּן אֲהוּבֶךָ
כִּי זֶה כַּמָּה נִכְסוֹף נִכְסַפְתִּי
לִרְאוֹת מְהֵרָה בְּתִפְאֶרֶת עֻזֶּךָ
אֵלֶּה חָמְדָה לִבִּי
וְחוּסָה נָא וְאַל תִּתְעַלֵּם', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria (Yedid Nefesh, stanza 3)', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Yedid_Nefesh.3'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'translation', 'en', 'Ancient One — let Your mercy be aroused,
and please have pity upon Your beloved child;
for it is long that I have yearned
to behold soon the glory of Your strength.
These my heart has desired,
please have pity and do not conceal Yourself.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria (Yedid Nefesh, stanza 3)', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Yedid_Nefesh.3'),
    ('67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'transliteration', 'he', 'Vatik yehemu na rachamecha
v''chusah na al bein ahuvecha
ki zeh kamah nichsof nichsafti
lir''ot m''heirah b''tiferet uzecha
eileh chamdah libi
v''chusah na v''al tit''alam', 'singjam', null, null),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'original', 'he', 'לְכוּ נְרַנְּנָה לַיהוָה
נָרִיעָה לְצוּר יִשְׁעֵנוּ
נְקַדְּמָה פָנָיו בְּתוֹדָה
בִּזְמִרוֹת נָרִיעַ לוֹ
כִּי אֵל גָּדוֹל יְהוָה
וּמֶלֶךְ גָּדוֹל עַל־כָּל־אֱלֹהִים', 'public_domain', 'Psalm 95:1–3, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.95.1-3'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'translation', 'en', 'O come, let us sing unto the LORD;
Let us shout for joy to the Rock of our salvation.
Let us come before His presence with thanksgiving,
Let us shout for joy unto Him with psalms.
For the LORD is a great God,
And a great King above all gods;', 'public_domain', 'Psalm 95:1–3, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.95.1-3'),
    ('a91a2beb-4e28-51a6-8a74-891ae7652f16', 'transliteration', 'he', 'L''chu n''ran''nah l''Adonai
nari''ah l''tzur yisheinu
N''kad''mah fanav b''todah
bizmirot nari''a lo
Ki El gadol Adonai
umelech gadol al kol elohim', 'singjam', null, null),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'original', 'he', 'נְקַדְּמָה פָנָיו בְּתוֹדָה
בִּזְמִרוֹת נָרִיעַ לוֹ', 'public_domain', 'Psalm 95:2, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.95.2'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'translation', 'en', 'Let us come before His presence with thanksgiving,
Let us shout for joy unto Him with psalms.', 'public_domain', 'Psalm 95:2, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.95.2'),
    ('7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'transliteration', 'he', 'N''kad''mah fanav b''todah
bizmirot nari''a lo', 'singjam', null, null),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'original', 'he', 'שִׁירוּ לַיהוָה שִׁיר חָדָשׁ
שִׁירוּ לַיהוָה כָּל־הָאָרֶץ
שִׁירוּ לַיהוָה בָּרֲכוּ שְׁמוֹ
בַּשְּׂרוּ מִיּוֹם־לְיוֹם יְשׁוּעָתוֹ
סַפְּרוּ בַגּוֹיִם כְּבוֹדוֹ
בְּכָל־הָעַמִּים נִפְלְאוֹתָיו
כִּי גָדוֹל יְהוָה וּמְהֻלָּל מְאֹד
נוֹרָא הוּא עַל־כָּל־אֱלֹהִים', 'public_domain', 'Psalm 96:1–4, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.96.1-4'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'translation', 'en', 'O sing unto the LORD a new song;
Sing unto the LORD, all the earth.
Sing unto the LORD, bless His name;
Proclaim His salvation from day to day.
Declare His glory among the nations,
His marvellous works among all the peoples.
For great is the LORD, and highly to be praised;
He is to be feared above all gods.', 'public_domain', 'Psalm 96:1–4, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.96.1-4'),
    ('efbada67-cafb-533e-a5a0-04c5656c8b52', 'transliteration', 'he', 'Shiru l''Adonai shir chadash
shiru l''Adonai kol ha''aretz
Shiru l''Adonai bar''chu sh''mo
bas''ru miyom l''yom y''shu''ato
Sap''ru vagoyim k''vodo
b''chol ha''amim nifl''otav
Ki gadol Adonai um''hulal m''od
nora hu al kol elohim', 'singjam', null, null),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'original', 'he', 'יִשְׂמְחוּ הַשָּׁמַיִם וְתָגֵל הָאָרֶץ
יִרְעַם הַיָּם וּמְלֹאוֹ', 'public_domain', 'Psalm 96:11, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.96.11'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'translation', 'en', 'Let the heavens be glad, and let the earth rejoice;
Let the sea roar, and the fulness thereof;', 'public_domain', 'Psalm 96:11, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.96.11'),
    ('97e08503-e61b-5792-b2fb-0847c37a81d5', 'transliteration', 'he', 'Yism''chu hashamayim v''tageil ha''aretz
yir''am hayam um''lo''o', 'singjam', null, null),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'original', 'he', 'יַעֲלֹז שָׂדַי וְכָל־אֲשֶׁר־בּוֹ
אָז יְרַנְּנוּ כָּל־עֲצֵי־יָעַר', 'public_domain', 'Psalm 96:12, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.96.12'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'translation', 'en', 'Let the field exult; and all that is therein;
Then shall all the trees of the wood sing for joy;', 'public_domain', 'Psalm 96:12, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.96.12'),
    ('08be443b-02f0-5291-978b-daa2e333e200', 'transliteration', 'he', 'Ya''aloz sadai v''chol asher bo
az y''ran''nu kol atzei ya''ar', 'singjam', null, null),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'original', 'he', 'אוֹר זָרֻעַ לַצַּדִּיק
וּלְיִשְׁרֵי־לֵב שִׂמְחָה
שִׂמְחוּ צַדִּיקִים בַּיהוָה
וְהוֹדוּ לְזֵכֶר קָדְשׁוֹ', 'public_domain', 'Psalm 97:11–12, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.97.11-12'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'translation', 'en', 'Light is sown for the righteous,
And gladness for the upright in heart.
Be glad in the LORD, ye righteous;
And give thanks to His holy name.', 'public_domain', 'Psalm 97:11–12, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.97.11-12'),
    ('475df616-b281-5f06-bcdd-690a5ffacc46', 'transliteration', 'he', 'Or zarua latzadik
ul''yishrei leiv simchah
Sim''chu tzadikim b''Adonai
v''hodu l''zeicher kodsho', 'singjam', null, null),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'original', 'he', 'הָרִיעוּ לַיהוָה כָּל־הָאָרֶץ
פִּצְחוּ וְרַנְּנוּ וְזַמֵּרוּ
זַמְּרוּ לַיהוָה בְּכִנּוֹר
בְּכִנּוֹר וְקוֹל זִמְרָה', 'public_domain', 'Psalm 98:4–5, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.98.4-5'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'translation', 'en', 'Shout unto the LORD, all the earth;
Break forth and sing for joy, yea, sing praises.
Sing praises unto the LORD with the harp;
With the harp and the voice of melody.', 'public_domain', 'Psalm 98:4–5, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.98.4-5'),
    ('6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'transliteration', 'he', 'Hari''u l''Adonai kol ha''aretz
pitzchu v''ran''nu v''zameiru
Zam''ru l''Adonai b''chinor
b''chinor v''kol zimrah', 'singjam', null, null),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'original', 'he', 'זַמְּרוּ לַיהוָה בְּכִנּוֹר
בְּכִנּוֹר וְקוֹל זִמְרָה
בַּחֲצֹצְרוֹת וְקוֹל שׁוֹפָר
הָרִיעוּ לִפְנֵי הַמֶּלֶךְ יְהוָה
יִרְעַם הַיָּם וּמְלֹאוֹ
תֵּבֵל וְיֹשְׁבֵי בָהּ
נְהָרוֹת יִמְחֲאוּ־כָף
יַחַד הָרִים יְרַנֵּנוּ
לִפְנֵי־יְהוָה כִּי בָא לִשְׁפֹּט הָאָרֶץ יִשְׁפֹּט־תֵּבֵל בְּצֶדֶק
וְעַמִּים בְּמֵישָׁרִים', 'public_domain', 'Psalm 98:5–9, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.98.5-9'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'translation', 'en', 'Sing praises unto the LORD with the harp;
With the harp and the voice of melody.
With trumpets and sound of the horn
Shout ye before the King, the LORD.
Let the sea roar, and the fulness thereof;
The world, and they that dwell therein;
Let the floods clap their hands;
Let the mountains sing for joy together;
Before the LORD, for He is come to judge the earth; He will judge the world with righteousness,
And the peoples with equity.', 'public_domain', 'Psalm 98:5–9, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.98.5-9'),
    ('f870ecce-65c0-5279-b981-16351c01ad66', 'transliteration', 'he', 'Zam''ru l''Adonai b''chinor
b''chinor v''kol zimrah
Bachatzotz''rot v''kol shofar
hari''u lifnei hamelech Adonai
Yir''am hayam um''lo''o
teiveil v''yosh''vei vah
N''harot yimcha''u chaf
yachad harim y''raneinu
Lifnei Adonai ki va lishpot ha''aretz yishpot teiveil b''tzedek
v''amim b''meisharim', 'singjam', null, null),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'original', 'he', 'רוֹמְמוּ יְהוָה אֱלֹהֵינוּ וְהִשְׁתַּחֲווּ לְהַר קָדְשׁוֹ
כִּי־קָדוֹשׁ יְהוָה אֱלֹהֵינוּ', 'public_domain', 'Psalm 99:9, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.99.9'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'translation', 'en', 'Exalt ye the LORD our God, And worship at His holy hill;
For the LORD our God is holy.', 'public_domain', 'Psalm 99:9, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.99.9'),
    ('b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'transliteration', 'he', 'Rom''mu Adonai Eloheinu v''hishtachavu l''har kodsho
ki kadosh Adonai Eloheinu', 'singjam', null, null),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'original', 'he', 'יְהוָה עֹז לְעַמּוֹ יִתֵּן
יְהוָה יְבָרֵךְ אֶת־עַמּוֹ בַשָּׁלוֹם', 'public_domain', 'Psalm 29:11, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.29.11'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'translation', 'en', 'The LORD will give strength unto His people;
The LORD will bless his people with peace.', 'public_domain', 'Psalm 29:11, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.29.11'),
    ('da228fc6-0b76-570d-bf69-a19447098dc9', 'transliteration', 'he', 'Adonai oz l''amo yitein
Adonai y''vareich et amo vashalom', 'singjam', null, null),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'original', 'he', 'לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

שָׁמוֹר וְזָכוֹר בְּדִבּוּר אֶחָד
הִשְׁמִיעָנוּ אֵל הַמְיוּחָד
יְהֹוָה אֶחָד וּשְׁמוֹ אֶחָד
לְשֵׁם וּלְתִפְאֶרֶת וְלִתְהִלָּה

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

לִקְרַאת שַׁבָּת לְכוּ וְנֵלְכָה
כִּי הִיא מְקוֹר הַבְּרָכָה
מֵרֹאשׁ מִקֶּדֶם נְסוּכָה
סוֹף מַעֲשֶׂה בְּמַחֲשָׁבָה תְּחִלָּה

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

מִקְדַּשׁ מֶלֶךְ עִיר מְלוּכָה
קוּמִי צְאִי מִתּוֹךְ הַהֲפֵכָה
רַב לָךְ שֶׁבֶת בְּעֵמֶק הַבָּכָא
וְהוּא יַחְמוֹל עָלַיִךְ חֶמְלָה

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

הִתְנַעֲרִי מֵעָפָר קוּמִי
לִבְשִׁי בִּגְדֵי תִפְאַרְתֵּךְ עַמִּי
עַל יַד בֶּן יִשַּׁי בֵּית הַלַּחְמִי
קָרְבָה אֶל נַפְשִׁי גְּאָלָהּ

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

הִתְעוֹרְרִי הִתְעוֹרְרִי
כִּי בָא אוֹרֵךְ קוּמִי אוֹרִי
עוּרִי עוּרִי שִׁיר דַּבֵּרִי
כְּבוֹד יְהֹוָה עָלַיִךְ נִגְלָה

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

לֹא תֵבוֹשִׁי וְלֹא תִכָּלְמִי
מַה תִּשְׁתּוֹחֲחִי וּמַה תֶּהֱמִי
בָּךְ יֶחֱסוּ עֲנִיֵּי עַמִּי
וְנִבְנְתָה עִיר עַל תִּלָּהּ

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

וְהָיוּ לִמְשִׁסָּה שֹׁסָיִךְ
וְרָחֲקוּ כָּל מְבַלְּעָיִךְ
יָשִׂישׂ עָלַיִךְ אֱלֹהָיִךְ
כִּמְשׂוֹשׂ חָתָן עַל כַּלָּה

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

יָמִין וּשְׂמֹאל תִּפְרוֹצִי
וְאֶת יְהֹוָה תַּעֲרִיצִי
עַל יַד אִישׁ בֶּן פַּרְצִי
וְנִשְׂמְחָה וְנָגִילָה

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה

בּוֹאִי בְשָׁלוֹם עֲטֶרֶת בַּעְלָהּ
גַּם בְּשִׂמְחָה וּבְצָהֳלָה
תּוֹךְ אֱמוּנֵי עַם סְגֻלָּה
בֹּאִי כַלָּה בֹּאִי כַלָּה בֹּאִי כַלָּה שַׁבָּת מַלְכְּתָא

לְכָה דוֹדִי לִקְרַאת כַּלָּה
פְּנֵי שַׁבָּת נְקַבְּלָה', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Lekha_Dodi'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'translation', 'en', 'Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

“Preserve” and “Remember” in a single utterance
the One Almighty caused us to hear;
Adonoy is One, and His Name is One;
for fame, for glory, and for praise.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

To greet the Sabbath, come let us go
for it is the source of blessing;
from the very beginning, of old, it was appointed;
last in creation, first in [God''s] thought.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

Sanctuary of the King, royal city,
arise, come forth from the upheaval;
too long have you dwelt in the valley of weeping;
He will show you abundant pity.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

Shake the dust off yourself, arise,
dress up in your garments of glory, my people;
through the son of Yishai the Bethlehemite,
draw near to my soul and redeem it.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

Wake up! wake up!
for your light has come, arise and shine.
Awaken! awaken! utter a song,
The glory of Adonoy is revealed upon you.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

Feel not ashamed or humiliated
why are you bowed down, why do you moan?
In you will take refuge the poor of my people;
and the city will be rebuilt on its ancient site.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

They will be ravaged, those who ravaged you,
and they will be cast far off, all who devour you.
Your God will rejoice over you
as a bridegroom rejoices over his bride.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

Right and left you will spread out.
and Adonoy, you will praise;
through the man descended from Peretz
we will rejoice and exult.

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.

Come in peace, crown of her husband,
come rejoicing and with good cheer;
amidst the faithful of the treasured people.
Come Bride, come Bride, come Bride, Shabbos Queen!

Come my Beloved Friend to greet the bride,
let us welcome the Sabbath.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Kabbalat_Shabbat,_Lekha_Dodi'),
    ('212d4917-2adc-47d4-9fc4-38fbdd11896c', 'transliteration', 'he', 'L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Shamor v''zachor b''dibur echad
hishmi''anu El ham''yuchad
Adonai echad ush''mo echad
l''shem ul''tiferet v''lit''hilah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Likrat Shabbat l''chu v''neil''chah
ki hi m''kor hab''rachah
meirosh mikedem n''suchah
sof ma''aseh b''machashavah t''chilah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Mikdash melech ir m''luchah
kumi tz''i mitoch hahafeichah
rav lach shevet b''eimek habacha
v''hu yachamol alayich chemlah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Hitna''ari mei''afar kumi
liv''shi bigdei tifartech ami
al yad ben Yishai beit halachmi
korvah el nafshi g''alah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Hitor''ri hitor''ri
ki va oreich kumi ori
uri uri shir dabeiri
k''vod Adonai alayich niglah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Lo teivoshi v''lo tikal''mi
mah tishtochachi umah tehemi
bach yechesu aniyei ami
v''nivn''tah ir al tilah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

V''hayu lim''shisah shosayich
v''rachaku kol m''val''ayich
yasis alayich Elohayich
kimsos chatan al kallah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Yamin us''mol tifrotzi
v''et Adonai ta''aritzi
al yad ish ben Partzi
v''nism''chah v''nagilah

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah

Bo''i v''shalom ateret ba''lah
gam b''simchah uv''tzoholah
toch emunei am s''gulah
bo''i chalah bo''i chalah bo''i chalah Shabbat malk''ta

L''chah dodi likrat kallah
p''nei Shabbat n''kab''lah', 'singjam', null, null),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'original', 'he', 'מִזְמוֹר שִׁיר לְיוֹם הַשַּׁבָּת
טוֹב לְהֹדוֹת לַיהוָה
וּלְזַמֵּר לְשִׁמְךָ עֶלְיוֹן
לְהַגִּיד בַּבֹּקֶר חַסְדֶּךָ
וֶאֱמוּנָתְךָ בַּלֵּילוֹת
עֲלֵי־עָשׂוֹר וַעֲלֵי־נָבֶל
עֲלֵי הִגָּיוֹן בְּכִנּוֹר
כִּי שִׂמַּחְתַּנִי יְהוָה בְּפָעֳלֶךָ
בְּמַעֲשֵׂי יָדֶיךָ אֲרַנֵּן
מַה־גָּדְלוּ מַעֲשֶׂיךָ יְהוָה
מְאֹד עָמְקוּ מַחְשְׁבֹתֶיךָ
אִישׁ־בַּעַר לֹא יֵדָע
וּכְסִיל לֹא־יָבִין אֶת־זֹאת
בִּפְרֹחַ רְשָׁעִים כְּמוֹ עֵשֶׂב וַיָּצִיצוּ כָּל־פֹּעֲלֵי אָוֶן
לְהִשָּׁמְדָם עֲדֵי־עַד
וְאַתָּה מָרוֹם לְעֹלָם יְהוָה
כִּי הִנֵּה אֹיְבֶיךָ יְהוָה כִּי־הִנֵּה אֹיְבֶיךָ יֹאבֵדוּ
יִתְפָּרְדוּ כָּל־פֹּעֲלֵי אָוֶן
וַתָּרֶם כִּרְאֵים קַרְנִי
בַּלֹּתִי בְּשֶׁמֶן רַעֲנָן
וַתַּבֵּט עֵינִי בְּשׁוּרָי בַּקָּמִים עָלַי מְרֵעִים תִּשְׁמַעְנָה אָזְנָי
צַדִּיק כַּתָּמָר יִפְרָח
כְּאֶרֶז בַּלְּבָנוֹן יִשְׂגֶּה
שְׁתוּלִים בְּבֵית יְהוָה
בְּחַצְרוֹת אֱלֹהֵינוּ יַפְרִיחוּ
עוֹד יְנוּבוּן בְּשֵׂיבָה
דְּשֵׁנִים וְרַעֲנַנִּים יִהְיוּ
לְהַגִּיד כִּי־יָשָׁר יְהוָה
צוּרִי וְלֹא־עַוְלָתָה בּוֹ', 'public_domain', 'Psalm 92:1–16, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.92.1-16'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'translation', 'en', 'A Psalm, a Song. For the sabbath day.
It is a good thing to give thanks unto the LORD,
And to sing praises unto Thy name, O Most High;
To declare Thy lovingkindness in the morning,
And Thy faithfulness in the night seasons,
With an instrument of ten strings, and with the psaltery;
With a solemn sound upon the harp.
For Thou, LORD, hast made me glad through Thy work;
I will exult in the works of Thy hands.
How great are Thy works, O LORD!
Thy thoughts are very deep.
A brutish man knoweth not,
Neither doth a fool understand this.
When the wicked spring up as the grass, And when all the workers of iniquity do flourish;
It is that they may be destroyed for ever.
But Thou, O LORD, art on high for evermore.
For, lo, Thine enemies, O LORD, For, lo, Thine enemies shall perish:
All the workers of iniquity shall be scattered.
But my horn hast Thou exalted like the horn of the wild-ox;
I am anointed with rich oil.
Mine eye also hath gazed on them that lie in wait for me, Mine ears have heard my desire of the evil-doers that rise up against me.
The righteous shall flourish like the palm-tree;
He shall grow like a cedar in Lebanon.
Planted in the house of the LORD,
They shall flourish in the courts of our God.
They shall still bring forth fruit in old age;
They shall be full of sap and richness;
To declare that the LORD is upright,
My Rock, in whom there is no unrighteousness.', 'public_domain', 'Psalm 92:1–16, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.92.1-16'),
    ('d8c1cf4d-e76e-515b-8e9b-30d680232137', 'transliteration', 'he', 'Mizmor shir l''yom haShabbat
Tov l''hodot l''Adonai
ul''zameir l''shimcha elyon
L''hagid baboker chasdecha
ve''emunat''cha baleilot
Alei asor va''alei navel
alei higayon b''chinor
Ki simachtani Adonai b''fo''olecha
b''ma''asei yadecha aranein
Mah gadlu ma''asecha Adonai
m''od amku machsh''votecha
Ish ba''ar lo yeda
uch''sil lo yavin et zot
Bifro''ach r''sha''im k''mo eisev vayatzitzu kol po''alei aven
l''hishamdam adei ad
V''atah marom l''olam Adonai
Ki hinei oy''vecha Adonai ki hinei oy''vecha yoveidu
yitpar''du kol po''alei aven
Vatarem kir''eim karni
baloti b''shemen ra''anan
Vatabeit eini b''shurai bakamim alai m''rei''im tishmanah oznai
Tzadik katamar yifrach
k''erez bal''vanon yisgeh
Sh''tulim b''veit Adonai
b''chatzrot Eloheinu yafrichu
Od y''nuvun b''seivah
d''sheinim v''ra''ananim yihyu
L''hagid ki yashar Adonai
tzuri v''lo avlatah bo', 'singjam', null, null),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'original', 'he', 'טוֹב לְהֹדוֹת לַיהוָה
וּלְזַמֵּר לְשִׁמְךָ עֶלְיוֹן
לְהַגִּיד בַּבֹּקֶר חַסְדֶּךָ
וֶאֱמוּנָתְךָ בַּלֵּילוֹת', 'public_domain', 'Psalm 92:2–3, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.92.2-3'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'translation', 'en', 'It is a good thing to give thanks unto the LORD,
And to sing praises unto Thy name, O Most High;
To declare Thy lovingkindness in the morning,
And Thy faithfulness in the night seasons,', 'public_domain', 'Psalm 92:2–3, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.92.2-3'),
    ('b80bf788-8575-5e51-bc86-079abef11ce3', 'transliteration', 'he', 'Tov l''hodot l''Adonai
ul''zameir l''shimcha elyon
L''hagid baboker chasdecha
ve''emunat''cha baleilot', 'singjam', null, null),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'original', 'he', 'מַה־גָּדְלוּ מַעֲשֶׂיךָ יְהוָה
מְאֹד עָמְקוּ מַחְשְׁבֹתֶיךָ
אִישׁ־בַּעַר לֹא יֵדָע
וּכְסִיל לֹא־יָבִין אֶת־זֹאת', 'public_domain', 'Psalm 92:6–7, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.92.6-7'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'translation', 'en', 'How great are Thy works, O LORD!
Thy thoughts are very deep.
A brutish man knoweth not,
Neither doth a fool understand this.', 'public_domain', 'Psalm 92:6–7, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.92.6-7'),
    ('96001b86-6c2b-5d57-b38a-572425004049', 'transliteration', 'he', 'Mah gadlu ma''asecha Adonai
m''od amku machsh''votecha
Ish ba''ar lo yeda
uch''sil lo yavin et zot', 'singjam', null, null),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'original', 'he', 'צַדִּיק כַּתָּמָר יִפְרָח
כְּאֶרֶז בַּלְּבָנוֹן יִשְׂגֶּה
שְׁתוּלִים בְּבֵית יְהוָה
בְּחַצְרוֹת אֱלֹהֵינוּ יַפְרִיחוּ
עוֹד יְנוּבוּן בְּשֵׂיבָה
דְּשֵׁנִים וְרַעֲנַנִּים יִהְיוּ
לְהַגִּיד כִּי־יָשָׁר יְהוָה
צוּרִי וְלֹא־עַוְלָתָה בּוֹ', 'public_domain', 'Psalm 92:13–16, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.92.13-16'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'translation', 'en', 'The righteous shall flourish like the palm-tree;
He shall grow like a cedar in Lebanon.
Planted in the house of the LORD,
They shall flourish in the courts of our God.
They shall still bring forth fruit in old age;
They shall be full of sap and richness;
To declare that the LORD is upright,
My Rock, in whom there is no unrighteousness.', 'public_domain', 'Psalm 92:13–16, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.92.13-16'),
    ('26ccb4cb-c58b-56fa-b55c-236a7108e434', 'transliteration', 'he', 'Tzadik katamar yifrach
k''erez bal''vanon yisgeh
Sh''tulim b''veit Adonai
b''chatzrot Eloheinu yafrichu
Od y''nuvun b''seivah
d''sheinim v''ra''ananim yihyu
L''hagid ki yashar Adonai
tzuri v''lo avlatah bo', 'singjam', null, null),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'original', 'he', 'יְהוָה מָלָךְ גֵּאוּת לָבֵשׁ לָבֵשׁ יְהוָה עֹז הִתְאַזָּר
אַף־תִּכּוֹן תֵּבֵל בַּל־תִּמּוֹט
נָכוֹן כִּסְאֲךָ מֵאָז
מֵעוֹלָם אָתָּה
נָשְׂאוּ נְהָרוֹת יְהוָה נָשְׂאוּ נְהָרוֹת קוֹלָם
יִשְׂאוּ נְהָרוֹת דָּכְיָם
מִקֹּלוֹת מַיִם רַבִּים אַדִּירִים מִשְׁבְּרֵי־יָם
אַדִּיר בַּמָּרוֹם יְהוָה
עֵדֹתֶיךָ נֶאֶמְנוּ מְאֹד לְבֵיתְךָ נַאֲוָה־קֹדֶשׁ
יְהוָה לְאֹרֶךְ יָמִים', 'public_domain', 'Psalm 93:1–5, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.93.1-5'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'translation', 'en', 'The LORD reigneth; He is clothed in majesty; The LORD is clothed, He hath girded Himself with strength;
Yea, the world is established, that it cannot be moved.
Thy throne is established of old;
Thou art from everlasting.
The floods have lifted up, O LORD, The floods have lifted up their voice;
The floods lift up their roaring.
Above the voices of many waters, The mighty breakers of the sea,
The LORD on high is mighty.
Thy testimonies are very sure, Holiness becometh Thy house,
O LORD, for evermore.', 'public_domain', 'Psalm 93:1–5, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.93.1-5'),
    ('4e936387-8aa5-5cce-b214-069bd0cca3a3', 'transliteration', 'he', 'Adonai malach gei''ut laveish laveish Adonai oz hitazar
af tikon teiveil bal timot
Nachon kis''acha mei''az
mei''olam atah
Nas''u n''harot Adonai nas''u n''harot kolam
yis''u n''harot dochyam
Mikolot mayim rabim adirim mishb''rei yam
adir bamarom Adonai
Eidotecha ne''em''nu m''od l''veit''cha na''avah kodesh
Adonai l''orech yamim', 'singjam', null, null),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'original', 'he', 'מִקֹּלוֹת מַיִם רַבִּים אַדִּירִים מִשְׁבְּרֵי־יָם
אַדִּיר בַּמָּרוֹם יְהוָה', 'public_domain', 'Psalm 93:4, Westminster Leningrad Codex (tanach.us), via Sefaria “Tanach with Ta''amei Hamikra”', 'https://www.sefaria.org/Psalms.93.4'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'translation', 'en', 'Above the voices of many waters, The mighty breakers of the sea,
The LORD on high is mighty.', 'public_domain', 'Psalm 93:4, The Holy Scriptures (JPS 1917), via Sefaria', 'https://www.sefaria.org/Psalms.93.4'),
    ('42dce7b9-a2aa-5d74-8655-39c281557086', 'transliteration', 'he', 'Mikolot mayim rabim adirim mishb''rei yam
adir bamarom Adonai', 'singjam', null, null),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'original', 'he', 'בָּרְכוּ אֶת יְהֹוָה הַמְבֹרָךְ
בָּרוּךְ יְהֹוָה הַמְבֹרָךְ לְעוֹלָם וָעֶד', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Barchu'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'translation', 'en', 'Bless Adonoy Who is blessed.
Blessed is Adonoy, Who is blessed forever and ever.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Barchu'),
    ('99559b96-da2e-54a6-b35b-0c4a373a27e1', 'transliteration', 'he', 'Bar''chu et Adonai ham''vorach
Baruch Adonai ham''vorach l''olam va''ed', 'singjam', null, null),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'original', 'he', 'בָּרוּךְ אַתָּה יְהֹוָה אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר בִּדְבָרוֹ מַעֲרִיב עֲרָבִים
בְּחָכְמָה פּוֹתֵחַ שְׁעָרִים
וּבִתְבוּנָה מְשַׁנֶּה עִתִּים
וּמַחֲלִיף אֶת־הַזְּמַנִּים
וּמְסַדֵּר אֶת־הַכּוֹכָבִים בְּמִשְׁמְרוֹתֵיהֶם בָּרָקִיעַ כִּרְצוֹנוֹ
בּוֹרֵא יוֹם וָלָיְלָה
גּוֹלֵל אוֹר מִפְּנֵי חֹשֶׁךְ וְחֹשֶׁךְ מִפְּנֵי אוֹר
וּמַעֲבִיר יוֹם וּמֵבִיא לָיְלָה
וּמַבְדִּיל בֵּין יוֹם וּבֵין לָיְלָה
יְהֹוָה צְבָאוֹת שְׁמוֹ
אֵל חַי וְקַיָּם תָּמִיד יִמְלֹךְ עָלֵינוּ לְעוֹלָם וָעֶד
בָּרוּךְ אַתָּה יְהֹוָה הַמַּעֲרִיב עֲרָבִים', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_First_Blessing_before_Shema'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'translation', 'en', 'Blessed are You, Adonoy, our God, King of the Universe, With His word He brings on evenings,
with wisdom He opens the gates (of heaven);
and with understanding changes the times
and alternates the seasons,
and arranges the stars in their watches, in the sky, according to His will.
He creates day and night,
He rolls the light away from before darkness, and darkness from before light;
He causes day to pass and brings night,
and separates between day and night;
Adonoy of Hosts is His Name.
The Almighty, [Who is] living and enduring will always reign over us forever and ever.
Blessed are You, Adonoy, Who brings on evening.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_First_Blessing_before_Shema'),
    ('d5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'transliteration', 'he', 'Baruch atah Adonai Eloheinu melech ha''olam asher bidvaro ma''ariv aravim
b''chochmah potei''ach sh''arim
uvitvunah m''shaneh itim
umachalif et haz''manim
um''sader et hakochavim b''mishm''roteihem baraki''a kirtzono
Borei yom valailah
golel or mipnei choshech v''choshech mipnei or
uma''avir yom umeivi lailah
umavdil bein yom uvein lailah
Adonai Tz''va''ot sh''mo
El chai v''kayam tamid yimloch aleinu l''olam va''ed
Baruch atah Adonai hama''ariv aravim', 'singjam', null, null),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'original', 'he', 'אַהֲבַת עוֹלָם בֵּית יִשְׂרָאֵל עַמְּךָ אָהָבְתָּ
תּוֹרָה וּמִצְוֹת חֻקִּים וּמִשְׁפָּטִים אוֹתָנוּ לִמַּדְתָּ
עַל כֵּן יְהֹוָה אֱלֹהֵינוּ
בְּשָׁכְבֵנוּ וּבְקוּמֵנוּ נָשִׂיחַ בְּחֻקֶּיךָ
וְנִשְׂמַח בְּדִבְרֵי תוֹרָתֶךָ וּבְמִצְוֹתֶיךָ לְעוֹלָם וָעֶד
כִּי הֵם חַיֵּינוּ וְאֹרֶךְ יָמֵינוּ
וּבָהֶם נֶהְגֶּה יוֹמָם וָלָיְלָה
וְאַהֲבָתְךָ אַל תָּסִיר מִמֶּנּוּ לְעוֹלָמִים
בָּרוּךְ אַתָּה יְהֹוָה אוֹהֵב עַמּוֹ יִשְׂרָאֵל', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_Second_Blessing_before_Shema'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'translation', 'en', '[With] An everlasting love You loved the House of Israel, Your people.
You taught us Torah and commandments, statutes and laws.
Therefore, Adonoy, our God,
when we lie down and when we rise, we will discuss Your statutes,
and rejoice in the words of Your Torah and in Your commandments forever.
For they are our life and they lengthen our days,
and on them we will meditate day and night.
[May] Your love never be removed from us.
Blessed are You, Adonoy, Who loves His people Israel.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_Second_Blessing_before_Shema'),
    ('cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'transliteration', 'he', 'Ahavat olam beit Yisrael amcha ahavta
Torah umitzvot chukim umishpatim otanu limadta
Al ken Adonai Eloheinu
b''shochbeinu uvkumeinu nasi''ach b''chukecha
v''nismach b''divrei Toratecha uv''mitzvotecha l''olam va''ed
Ki hem chayeinu v''orech yameinu
uvahem nehgeh yomam valailah
V''ahavat''cha al tasir mimenu l''olamim
Baruch atah Adonai ohev amo Yisrael', 'singjam', null, null),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'original', 'he', 'שְׁמַע יִשְׂרָאֵל יְהֹוָה אֱלֹהֵינוּ יְהֹוָה אֶחָד
בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_Shema'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'translation', 'en', 'Hear, Israel: Adonoy is our God, Adonoy is One.
Blessed [is His] Name, Whose glorious kingdom is forever and ever.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_Shema'),
    ('24b64acd-3b27-597c-a66c-d2775c670d00', 'transliteration', 'he', 'Sh''ma Yisrael Adonai Eloheinu Adonai echad
Baruch shem k''vod malchuto l''olam va''ed', 'singjam', null, null),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'original', 'he', 'וְאָהַבְתָּ אֵת יְהוָה אֱלֹהֶיךָ
בְּכָל־לְבָבְךָ וּבְכָל־נַפְשְׁךָ וּבְכָל־מְאֹדֶךָ
וְהָיוּ הַדְּבָרִים הָאֵלֶּה אֲשֶׁר אָנֹכִי מְצַוְּךָ הַיּוֹם עַל־לְבָבֶךָ
וְשִׁנַּנְתָּם לְבָנֶיךָ וְדִבַּרְתָּ בָּם
בְּשִׁבְתְּךָ בְּבֵיתֶךָ וּבְלֶכְתְּךָ בַדֶּרֶךְ
וּבְשָׁכְבְּךָ וּבְקוּמֶךָ
וּקְשַׁרְתָּם לְאוֹת עַל־יָדֶךָ
וְהָיוּ לְטֹטָפֹת בֵּין עֵינֶיךָ
וּכְתַבְתָּם עַל־מְזוּזֹת בֵּיתֶךָ וּבִשְׁעָרֶיךָ', 'public_domain', 'Deuteronomy 6:5–9, Westminster Leningrad Codex (tanach.us)', 'https://www.sefaria.org/Deuteronomy.6.5-9'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'translation', 'en', 'And thou shalt love the LORD thy God
with all thy heart, and with all thy soul, and with all thy might.
And these words, which I command thee this day, shall be upon thy heart;
and thou shalt teach them diligently unto thy children, and shalt talk of them
when thou sittest in thy house, and when thou walkest by the way,
and when thou liest down, and when thou risest up.
And thou shalt bind them for a sign upon thy hand,
and they shall be for frontlets between thine eyes.
And thou shalt write them upon the door-posts of thy house, and upon thy gates.', 'public_domain', 'Deuteronomy 6:5–9, The Holy Scriptures (JPS 1917)', 'https://www.sefaria.org/Deuteronomy.6.5-9'),
    ('34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'transliteration', 'he', 'V''ahavta et Adonai Elohecha
b''chol l''vav''cha uv''chol nafsh''cha uv''chol m''odecha
V''hayu had''varim ha''eileh asher anochi m''tzav''cha hayom al l''vavecha
V''shinantam l''vanecha v''dibarta bam
b''shivt''cha b''veitecha uv''lecht''cha vaderech
uv''shochb''cha uv''kumecha
Ukshartam l''ot al yadecha
v''hayu l''totafot bein einecha
Uchtavtam al m''zuzot beitecha uvisharecha', 'singjam', null, null),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'original', 'he', 'אֱמֶת וֶאֱמוּנָה כָּל־זֹאת וְקַיָּם עָלֵינוּ
כִּי הוּא יְהֹוָה אֱלֹהֵינוּ וְאֵין זוּלָתוֹ
וַאֲנַחְנוּ יִשְׂרָאֵל עַמּוֹ
הַפּוֹדֵנוּ מִיַּד מְלָכִים מַלְכֵּנוּ הַגּוֹאֲלֵנוּ מִכַּף כָּל־הֶעָרִיצִים
הָאֵל הַנִּפְרָע לָנוּ מִצָּרֵינוּ וְהַמְשַׁלֵּם גְּמוּל לְכָל אֹיְבֵי נַפְשֵׁנוּ
הָעֹשֶׂה גְדוֹלוֹת עַד־אֵין חֵקֶר וְנִפְלָאוֹת עַד־אֵין מִסְפָּר
הַשָּׂם נַפְשֵׁנוּ בַּחַיִּים וְלֹא־נָתַן לַמּוֹט רַגְלֵנוּ
הַמַּדְרִיכֵנוּ עַל בָּמוֹת אֹיְבֵינוּ וַיָּרֶם קַרְנֵנוּ עַל כָּל־שׂוֹנְאֵינוּ
הָעֹשֶׂה לָּנוּ נִסִּים וּנְקָמָה בְּפַרְעֹה אוֹתוֹת וּמוֹפְתִים בְּאַדְמַת בְּנֵי חָם
הַמַּכֶּה בְעֶבְרָתוֹ כָּל בְּכוֹרֵי מִצְרָיִם וַיּוֹצֵא אֶת־עַמּוֹ יִשְׂרָאֵל מִתּוֹכָם לְחֵרוּת עוֹלָם
הַמַּעֲבִיר בָּנָיו בֵּין גִּזְרֵי יַם סוּף אֶת־רוֹדְפֵיהֶם וְאֶת־שׂוֹנְאֵיהֶם בִּתְהוֹמוֹת טִבַּע
וְרָאוּ בָנָיו גְּבוּרָתוֹ שִׁבְּחוּ וְהוֹדוּ לִשְׁמוֹ
וּמַלְכוּתוֹ בְרָצוֹן קִבְּלוּ עֲלֵיהֶם
מֹשֶׁה וּבְנֵי יִשְׂרָאֵל לְךָ עָנוּ שִׁירָה בְּשִׂמְחָה רַבָּה וְאָמְרוּ כֻלָּם', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_First_Blessing_after_Shema'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'translation', 'en', 'True and faithful is all this, and it is permanently established with us
that He is Adonoy, our God, and there is nothing besides Him,
and that we, Israel, are His people.
[He] Who liberated us from the hand of kings, [is] our King, Who redeemed us from the grasp of all the tyrants.
[He is] the Almighty Who exacts payment [punishment] from our oppressors, and brings retribution on all those who are enemies of our soul.
He does great things beyond comprehension, miracles and wonders without number.
He sustains our soul in life and does not allow our feet to slip.
He makes us tread upon the high places of our enemies, and exalts our strength over all who hate us.
He performed miracles for us and vengeance upon Pharaoh, signs and wonders in the land of the Hamites.
He slew in His wrath, all the firstborn of Egypt, and brought out His people, Israel, from their midst to everlasting freedom.
He led His children through the divided parts of the Sea of Reeds, their pursuers and their enemies He drowned in its depths.
And His children saw His mighty power — they praised and gave thanks to His Name,
His sovereignty they willingly accepted;
Moses and the children of Israel sang unto You with great joy, and they all said:', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_First_Blessing_after_Shema'),
    ('7be2e863-c875-521d-879c-02ae7b3110c3', 'transliteration', 'he', 'Emet ve''emunah kol zot v''kayam aleinu
ki hu Adonai Eloheinu v''ein zulato
va''anachnu Yisrael amo
Hapodeinu miyad m''lachim malkeinu hago''aleinu mikaf kol he''aritzim
Ha''El hanifra lanu mitzareinu v''ham''shalem g''mul l''chol oy''vei nafsheinu
Ha''oseh g''dolot ad ein cheiker v''nifla''ot ad ein mispar
Hasam nafsheinu bachayim v''lo natan lamot ragleinu
Hamadricheinu al bamot oy''veinu vayarem karneinu al kol son''einu
Ha''oseh lanu nisim un''kamah b''Faroh otot umof''tim b''admat b''nei Cham
Hamakeh v''evrato kol b''chorei Mitzrayim vayotzei et amo Yisrael mitocham l''cheirut olam
Hama''avir banav bein gizrei Yam Suf et rod''feihem v''et son''eihem bit''homot tiba
V''ra''u vanav g''vurato shib''chu v''hodu lishmo
Umalchuto v''ratzon kib''lu aleihem
Moshe uv''nei Yisrael l''cha anu shirah b''simchah rabah v''am''ru chulam', 'singjam', null, null),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'original', 'he', 'מִי כָמֹכָה בָּאֵלִם יְהֹוָה
מִי כָּמֹכָה נֶאְדָּר בַּקֹּדֶשׁ
נוֹרָא תְהִלֹּת עֹשֵׂה פֶלֶא
מַלְכוּתְךָ רָאוּ בָנֶיךָ בּוֹקֵעַ יָם לִפְנֵי מֹשֶׁה
זֶה אֵלִי עָנוּ וְאָמְרוּ
יְהֹוָה יִמְלֹךְ לְעֹלָם וָעֶד
וְנֶאֱמַר כִּי־פָדָה יְהֹוָה אֶת יַעֲקֹב וּגְאָלוֹ מִיַּד חָזָק מִמֶּנּוּ
בָּרוּךְ אַתָּה יְהֹוָה גָּאַל יִשְׂרָאֵל', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_First_Blessing_after_Shema'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'translation', 'en', '“Who is like You among the mighty, Adonoy!
Who is like You? [You are] adorned in holiness,
awesome in praise, performing wonders”
Your children beheld Your sovereignty when You divided the sea before Moses.
“This is my God,” they exclaimed, and declared,
“Adonoy will reign forever and ever.”
And it is said, “For Adonoy has liberated Jacob and redeemed him from a hand, mightier than his.”
Blessed are You, Adonoy Who has redeemed Israel.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_First_Blessing_after_Shema'),
    ('4127b741-da04-5042-bf89-178dad62a62c', 'transliteration', 'he', 'Mi chamocha ba''eilim Adonai
mi kamocha ne''dar bakodesh
nora t''hilot oseh fele
Malchut''cha ra''u vanecha bokei''a yam lifnei Moshe
zeh Eli anu v''am''ru
Adonai yimloch l''olam va''ed
V''ne''emar ki fadah Adonai et Ya''akov ug''alo miyad chazak mimenu
Baruch atah Adonai ga''al Yisrael', 'singjam', null, null),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'original', 'he', 'הַשְׁכִּיבֵנוּ יְהֹוָה אֱלֹהֵינוּ לְשָׁלוֹם
וְהַעֲמִידֵנוּ מַלְכֵּנוּ לְחַיִּים
וּפְרוֹשׂ עָלֵינוּ סֻכַּת שְׁלוֹמֶךָ
וְתַקְּנֵנוּ בְּעֵצָה טוֹבָה מִלְּפָנֶיךָ
וְהוֹשִׁיעֵנוּ לְמַעַן שְׁמֶךָ
וְהָגֵן בַּעֲדֵנוּ
וְהָסֵר מֵעָלֵינוּ אוֹיֵב דֶּבֶר וְחֶרֶב וְרָעָב וְיָגוֹן
וְהָסֵר שָׂטָן מִלְּפָנֵינוּ וּמֵאַחֲרֵינוּ
וּבְצֵל כְּנָפֶיךָ תַּסְתִּירֵנוּ
כִּי אֵל שׁוֹמְרֵנוּ וּמַצִּילֵנוּ אָתָּה
כִּי אֵל מֶלֶךְ חַנּוּן וְרַחוּם אָתָּה
וּשְׁמוֹר צֵאתֵנוּ וּבוֹאֵנוּ לְחַיִּים וּלְשָׁלוֹם מֵעַתָּה וְעַד עוֹלָם
וּפְרוֹשׂ עָלֵינוּ סֻכַּת שְׁלוֹמֶךָ
בָּרוּךְ אַתָּה יְהֹוָה
הַפּוֹרֵשׂ סֻכַּת שָׁלוֹם עָלֵינוּ וְעַל כָּל עַמּוֹ יִשְׂרָאֵל וְעַל יְרוּשָׁלָיִם', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_Second_Blessing_after_Shema'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'translation', 'en', 'Adonoy our God; make us lie down in peace,
our King, raise us again to life.
Spread over us the shelter of Your peace,
and direct us to better ourselves through Your good counsel;
and deliver us for Your Name''s sake.
Shield us,
and remove from us enemies, pestilence, sword, famine and sorrow.
Remove the adversary from before us and from behind us,
and shelter us in the shadow of Your wings.
For, Almighty, You are our Protector and Rescuer,
For, Almighty You are a gracious and merciful King.
Guard our going out and our coming in for life and peace for now forever.
And spread over us the shelter of Your peace.
Blessed are You, Adonoy,
Who spreads the shelter of peace over us and over all His people, Israel and over Jerusalem.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Blessings_of_the_Shema,_Second_Blessing_after_Shema'),
    ('732a4ce4-7d9c-536f-ace0-17832af886f4', 'transliteration', 'he', 'Hashkiveinu Adonai Eloheinu l''shalom
v''ha''amideinu malkeinu l''chayim
Ufros aleinu sukat sh''lomecha
v''tak''neinu b''eitzah tovah mil''fanecha
v''hoshi''einu l''ma''an sh''mecha
v''hagein ba''adeinu
v''haseir me''aleinu oyeiv dever v''cherev v''ra''av v''yagon
v''haseir satan mil''faneinu ume''achareinu
uv''tzeil k''nafecha tastireinu
ki El shom''reinu umatzileinu atah
ki El melech chanun v''rachum atah
Ushmor tzeiteinu uvo''einu l''chayim ul''shalom me''atah v''ad olam
Ufros aleinu sukat sh''lomecha
Baruch atah Adonai
haporeis sukat shalom aleinu v''al kol amo Yisrael v''al Y''rushalayim', 'singjam', null, null),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'original', 'he', 'וְשָׁמְרוּ בְנֵי־יִשְׂרָאֵל אֶת־הַשַּׁבָּת
לַעֲשׂוֹת אֶת־הַשַּׁבָּת לְדֹרֹתָם בְּרִית עוֹלָם
בֵּינִי וּבֵין בְּנֵי יִשְׂרָאֵל אוֹת הִוא לְעֹלָם
כִּי־שֵׁשֶׁת יָמִים עָשָׂה יְהוָה אֶת־הַשָּׁמַיִם וְאֶת־הָאָרֶץ
וּבַיּוֹם הַשְּׁבִיעִי שָׁבַת וַיִּנָּפַשׁ', 'public_domain', 'Exodus 31:16–17, Westminster Leningrad Codex (tanach.us)', 'https://www.sefaria.org/Exodus.31.16-17'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'translation', 'en', 'Wherefore the children of Israel shall keep the sabbath,
to observe the sabbath throughout their generations, for a perpetual covenant.
It is a sign between Me and the children of Israel for ever;
for in six days the LORD made heaven and earth,
and on the seventh day He ceased from work and rested.', 'public_domain', 'Exodus 31:16–17, The Holy Scriptures (JPS 1917)', 'https://www.sefaria.org/Exodus.31.16-17'),
    ('3df22e46-08b8-55cc-a1b9-be8493d75d31', 'transliteration', 'he', 'V''sham''ru v''nei Yisrael et haShabbat
la''asot et haShabbat l''dorotam b''rit olam
Beini uvein b''nei Yisrael ot hi l''olam
ki sheishet yamim asah Adonai et hashamayim v''et ha''aretz
uvayom hash''vi''i shavat vayinafash', 'singjam', null, null),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'original', 'he', 'יִשְׂמְחוּ בְמַלְכוּתְךָ שׁוֹמְרֵי שַׁבָּת וְקוֹרְאֵי עֹנֶג
עַם מְקַדְּשֵׁי שְׁבִיעִי
כֻּלָּם יִשְׂבְּעוּ וְיִתְעַנְּגוּ מִטּוּבֶךָ
וּבַשְּׁבִיעִי רָצִיתָ בּוֹ וְקִדַּשְׁתּוֹ
חֶמְדַּת יָמִים אוֹתוֹ קָרָאתָ
זֵכֶר לְמַעֲשֵׂה בְרֵאשִׁית', 'public_domain', 'Daat Siddur Ashkenaz (Shabbat Musaf), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Musaf_LeShabbat,_Amidah,_Sanctity_of_the_Day,_For_Shabbat'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'translation', 'en', 'They will rejoice in Your Kingship those who preserve the Shabbos and call it a delight.
The people who sanctify the seventh [day]
will all be satisfied and delighted from Your goodness.
And in the seventh [day], You took pleasure and made it holy.
“Most desirable of days,” You called it,
in commemoration of the work of the [world''s] beginning.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria (Siddur Sefard, Shabbat Eve Maariv)', 'https://www.sefaria.org/Siddur_Sefard,_Shabbat_Eve_Maariv,_Amidah'),
    ('4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'transliteration', 'he', 'Yism''chu v''malchut''cha shomrei Shabbat v''kor''ei oneg
am m''kad''shei sh''vi''i
kulam yisb''u v''yit''an''gu mituvecha
Uvash''vi''i ratzita bo v''kidashto
chemdat yamim oto karata
zecher l''ma''aseh v''reishit', 'singjam', null, null),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'original', 'he', 'אֲדֹנָי שְׂפָתַי תִּפְתָּח
וּפִי יַגִּיד תְּהִלָּתֶךָ', 'public_domain', 'Psalm 51:17, Westminster Leningrad Codex (tanach.us)', 'https://www.sefaria.org/Psalms.51.17'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'translation', 'en', 'O Lord, open Thou my lips;
and my mouth shall declare Thy praise.', 'public_domain', 'Psalm 51:17, The Holy Scriptures (JPS 1917)', 'https://www.sefaria.org/Psalms.51.17'),
    ('759ca679-389f-528c-bac3-0b81205a3cab', 'transliteration', 'he', 'Adonai s''fatai tiftach
ufi yagid t''hilatecha', 'singjam', null, null),
    ('5825117b-379d-511a-8b06-7149d873b124', 'original', 'he', 'אַתָּה גִבּוֹר לְעוֹלָם אֲדֹנָי
מְחַיֶּה מֵתִים אַתָּה רַב לְהוֹשִׁיעַ
מַשִּׁיב הָרוּחַ וּמוֹרִיד הַגֶּשֶׁם
מְכַלְכֵּל חַיִּים בְּחֶסֶד
מְחַיֵּה מֵתִים בְּרַחֲמִים רַבִּים
סוֹמֵךְ נוֹפְלִים וְרוֹפֵא חוֹלִים וּמַתִּיר אֲסוּרִים
וּמְקַיֵּם אֱמוּנָתוֹ לִישֵׁנֵי עָפָר
מִי כָמוֹךָ בַּעַל גְּבוּרוֹת וּמִי דּוֹמֶה לָּךְ
מֶלֶךְ מֵמִית וּמְחַיֶּה וּמַצְמִיחַ יְשׁוּעָה
וְנֶאֱמָן אַתָּה לְהַחֲיוֹת מֵתִים
בָּרוּךְ אַתָּה יְהֹוָה מְחַיֵּה הַמֵּתִים', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Divine_Might'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'translation', 'en', 'You are mighty forever, my Master;
You are the Resurrector of the dead the Powerful One to deliver us.
Causer of the wind to blow and of the rain to fall.
Sustainer of the living with kindliness,
Resurrector of the dead with great mercy,
Supporter of the fallen, and Healer of the sick, and Releaser of the imprisoned,
and Fulfiller of His faithfulness to those who sleep in the dust.
Who is like You, Master of mighty deeds, and who can be compared to You?
King Who causes death and restores life, and causes deliverance to sprout forth.
And You are faithful to restore the dead to life.
Blessed are You, Adonoy, Resurrector of the dead.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Divine_Might'),
    ('5825117b-379d-511a-8b06-7149d873b124', 'transliteration', 'he', 'Atah gibor l''olam Adonai
m''chayeh meitim atah rav l''hoshi''a
Mashiv haru''ach umorid hagashem
M''chalkeil chayim b''chesed
m''chayeh meitim b''rachamim rabim
someich noflim v''rofei cholim umatir asurim
um''kayeim emunato lisheinei afar
Mi chamocha ba''al g''vurot umi domeh lach
melech meimit um''chayeh umatzmi''ach y''shu''ah
V''ne''eman atah l''hachayot meitim
Baruch atah Adonai m''chayeh hameitim', 'singjam', null, null),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'original', 'he', 'אַתָּה קָדוֹשׁ וְשִׁמְךָ קָדוֹשׁ
וּקְדוֹשִׁים בְּכָל־יוֹם יְהַלְלוּךָ סֶּלָה
בָּרוּךְ אַתָּה יְהֹוָה הָאֵל הַקָּדוֹשׁ', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Holines_of_God''s_Name'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'translation', 'en', 'You are holy and Your Name is holy
and holy beings praise You every day, forever.
Blessed are You, Adonoy, the Almighty, the Holy One.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Holines_of_God''s_Name'),
    ('5760b32d-9c67-5795-b7d0-14400dfaaee5', 'transliteration', 'he', 'Atah kadosh v''shimcha kadosh
uk''doshim b''chol yom y''hal''lucha selah
Baruch atah Adonai ha''El hakadosh', 'singjam', null, null),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'original', 'he', 'יָהּ, אָנָה אֶמְצָאֶךָּ?
מְקוֹמְךָ נַעֲלָה וְנֶעְלָם!
וְאָנָה לֹא אֶמְצָאֶךָּ?
כְּבוֹדְךָ מָלֵא עוֹלָם!

הַנִּמְצָא בַקְּרָבִים
אַפְסֵי אֶרֶץ הֵקִים,
הַמִּשְׂגָּב לַקְּרוֹבִים,
הַמִּבְטָח לָרְחוֹקִים,
אַתָּה יוֹשֵׁב כְּרוּבִים,
אַתָּה שׁוֹכֵן שְׁחָקִים.
תִּתְהַלֵּל בִּצְבָאֲךָ –
וְאַתְּ עַל רֹאשׁ מַהֲלָלָם,
גַּלְגַּל לֹא־יִשָּׂאֲךָ
אַף כִּי חַדְרֵי אוּלָם!

וּבְהִנָּשְׂאֲךָ עֲלֵיהֶם
עַל כֵּס נִשָּׂא וָרָם,
אַתָּה קָרוֹב אֲלֵיהֶם
מִרוּחָם וּמִבְּשָׂרָם,
פִּיהֶם יָעִיד בָּהֶם,
כִּי אֵין בִּלְתְּךָ יוֹצְרָם.
מִי זֶה לֹא יִרָאֲךָ –
וְעֹל מַלְכוּתְךָ עֻלָּם?
אוֹ מִי לֹא יִקְרָאֲךָ –
וְאַתָּה נוֹתֵן אָכְלָם?

דָּרַשְׁתִּי קִרְבָתְךָ,
בְּכׇל־לִבִּי קְרָאתִיךָ,
וּבְצֵאתִי לִקְרָאתְךָ –
לִקְרָאתִי מצָאתִיךָ,
וּבְפִלאֵי גְבוּרָתְךָ
בַּקֹּדֶשׁ חֲזִיתִיךָ.
מִי יֹאמַר לֹא רָאֲךָ?
הֵן שָׁמַיִם וְחֵילָם
יַגִּידוּ מוֹרָאֲךָ
בְּלִי נִשְׁמַע קוֹלָם!

הַאֻמְנָם כִּי יֵשֵׁב
אֱלֹהִים אֶת־הָאָדָם?
וּמַה יַחְשֹׁב כׇּל־חוֹשֵׁב,
אֲשֶׁר בָּעָפָר יְסוֹדָם –
וְאַתָּה קָדוֹשׁ יוֹשֵׁב
תְּהִלּוֹתָם וּכְבוֹדָם!
חַיּוֹת יוֹדוּ פִלְאֲךָ
הָעוֹמְדוֹת בְּרוּם עוֹלָם,
עַל רָאשֵׁיהֶם כִּסְאֲךָ –
וְאַתָּה נוֹשֵׂא כֻלָּם!', 'public_domain', 'Yehuda Halevi, transcribed by Project Ben-Yehuda, via the Open Siddur Project', 'https://opensiddur.org/prayers/solilunar/shabbat/motsei-shabbat/yah-where-shall-i-find-you-a-piyyut-by-yehudah-halevi-ca-early-12th-c/'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'translation', 'en', 'Yah, where shall I find you?
High and hidden is your place;
And where shall I not find you?
The world is full of your kavod.

Found in the innermost being,
He established the ends of the earth:
Refuge for the near,
Safe Haven for those far off.
You dwell amid the Keruvim,
You abide in the clouds;
You are praised by your angelic legion
Yet are raised above their praise.
The whirling worlds cannot contain you;
How then the chambers of a temple?

And though you be uplifted over them
Upon a throne high and exalted,
Yet are you near to them,
Of their very spirit and their flesh.
Their own mouth testifies for them
That you alone are their Maker.
Who shall not revere you,
Since the yoke of your kingdom is their yoke?
Or who shall not call to you,
Since you give them their food?

I have sought your nearness,
With all my heart have I called you,
And going out to meet you
I found you coming toward me,
Even as, in the wonder of your might,
In the sanctuary I have beheld you.
Who shall say they have not seen you?
Lo, the Heavens and their constellations
Declare reverence of you,
Though their voice is not heard.

How then, in reality, can
Elohim dwell with humanity?
What can they think, every thinking being,
Whose foundation is in the dust,
How you, Holy One, are dwelling
Amid their praises and their kavod?
Angels adore your wonder,
Standing in the everlasting height;
Over their heads is your throne,
Meanwhile, you uphold them all!', 'cc_by_sa', 'Nina Salaman (1924, Jewish Publication Society), adapted by Aharon N. Varady, via the Open Siddur Project (CC BY-SA 4.0)', 'https://opensiddur.org/prayers/solilunar/shabbat/motsei-shabbat/yah-where-shall-i-find-you-a-piyyut-by-yehudah-halevi-ca-early-12th-c/'),
    ('f439ee0e-a13d-5e52-85e2-a572f4617f86', 'transliteration', 'he', 'Yah, anah emtza''echa
m''kom''cha na''aleh v''ne''lam
V''anah lo emtza''echa
k''vod''cha malei olam

Hanimtza vak''ravim
afsei eretz heikim
hamisgav lak''rovim
hamivtach lar''chokim
Atah yosheiv k''ruvim
atah shochein sh''chakim
tit''haleil bitzva''acha
v''at al rosh mahalalam
Galgal lo yisa''acha
af ki chadrei ulam

Uv''hinas''acha aleihem
al kes nisa varam
Atah karov aleihem
mirucham umib''saram
pihem ya''id bahem
ki ein bilt''cha yotz''ram
Mi zeh lo yira''acha
v''ol malchut''cha ulam
O mi lo yikra''acha
v''atah notein ochlam

Darashti kirvat''cha
b''chol libi k''raticha
uv''tzeiti likrat''cha
likrati m''tzaticha
Uv''fil''ei g''vurat''cha
bakodesh chaziticha
Mi yomar lo ra''acha
hein shamayim v''cheilam
yagidu mora''acha
b''li nishma kolam

Ha''umnam ki yeisheiv
Elohim et ha''adam
Umah yachshov kol chosheiv
asher ba''afar y''sodam
v''atah kadosh yosheiv
t''hilotam uch''vodam
Chayot yodu fil''acha
ha''om''dot b''rum olam
al rasheihem kis''acha
v''atah nosei chulam', 'singjam', null, null),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'original', 'he', 'רְצֵה יְהֹוָה אֱלֹהֵינוּ בְּעַמְּךָ יִשְׂרָאֵל וּבִתְפִלָּתָם
וְהָשֵׁב אֶת הָעֲבוֹדָה לִדְבִיר בֵּיתֶךָ
וְאִשֵּׁי יִשְׂרָאֵל וּתְפִלָּתָם בְּאַהֲבָה תְקַבֵּל בְּרָצוֹן
וּתְהִי לְרָצוֹן תָּמִיד עֲבוֹדַת יִשְׂרָאֵל עַמֶּךָ
וְתֶחֱזֶינָה עֵינֵינוּ בְּשׁוּבְךָ לְצִיּוֹן בְּרַחֲמִים
בָּרוּךְ אַתָּה יְהֹוָה הַמַּחֲזִיר שְׁכִינָתוֹ לְצִיּוֹן', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Temple_Service'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'translation', 'en', 'Be pleased, Adonoy, our God, with Your people, Israel, and their prayer;
and restore the service to the Holy of Holies in Your abode,
and the fire-offerings of Israel; and accept their prayer, lovingly and willingly.
And may You always find pleasure with the service of Your people, Israel.
And may our eyes behold Your merciful return to Zion.
Blessed are You, Adonoy, Who returns His Divine Presence to Zion.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Temple_Service'),
    ('e9b526d8-7590-5470-9a4a-96e64b89940b', 'transliteration', 'he', 'R''tzeih Adonai Eloheinu b''amcha Yisrael uvit''filatam
v''hasheiv et ha''avodah lidvir beitecha
v''ishei Yisrael ut''filatam b''ahavah t''kabeil b''ratzon
ut''hi l''ratzon tamid avodat Yisrael amecha
V''techezenah eineinu b''shuv''cha l''Tziyon b''rachamim
Baruch atah Adonai hamachazir sh''chinato l''Tziyon', 'singjam', null, null),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'original', 'he', 'מוֹדִים אֲנַחְנוּ לָךְ
שָׁאַתָּה הוּא יְהֹוָה אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ לְעוֹלָם וָעֶד
צוּר חַיֵּינוּ מָגֵן יִשְׁעֵנוּ אַתָּה הוּא לְדוֹר וָדוֹר
נוֹדֶה לְּךָ וּנְסַפֵּר תְּהִלָּתֶךָ
עַל־חַיֵּינוּ הַמְּסוּרִים בְּיָדֶךָ
וְעַל נִשְׁמוֹתֵינוּ הַפְּקוּדוֹת לָךְ
וְעַל נִסֶּיךָ שֶׁבְּכָל יוֹם עִמָּנוּ
וְעַל נִפְלְאוֹתֶיךָ וְטוֹבוֹתֶיךָ שֶׁבְּכָל עֵת עֶרֶב וָבֹקֶר וְצָהֳרָיִם
הַטּוֹב כִּי לֹא כָלוּ רַחֲמֶיךָ
וְהַמְרַחֵם כִּי לֹא תַמּוּ חֲסָדֶיךָ
מֵעוֹלָם קִוִּינוּ לָךְ
וְעַל־כֻּלָּם יִתְבָּרַךְ וְיִתְרוֹמַם שִׁמְךָ מַלְכֵּנוּ תָּמִיד לְעוֹלָם וָעֶד
וְכֹל הַחַיִּים יוֹדוּךָ סֶּלָה
וִיהַלְלוּ אֶת־שִׁמְךָ בֶּאֱמֶת הָאֵל יְשׁוּעָתֵנוּ וְעֶזְרָתֵנוּ סֶלָה
בָּרוּךְ אַתָּה יְהֹוָה הַטּוֹב שִׁמְךָ וּלְךָ נָאֶה לְהוֹדוֹת', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Thanksgiving'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'translation', 'en', 'We are thankful to You
that You Adonoy are our God and the God of our fathers forever;
Rock of our lives, You are the Shield of our deliverance in every generation.
We will give thanks to You and recount Your praise,
for our lives which are committed into Your hand,
and for our souls which are entrusted to You,
and for Your miracles of every day with us,
and for Your wonders and benefactions at all times — evening, morning and noon.
(You are) The Beneficent One — for Your compassion is never withheld;
And (You are) the Merciful One — for Your kindliness never ceases;
we have always placed our hope in You.
And for all the foregoing may Your Name, our King, constantly be blessed and extolled, forever and ever.
And all the living shall thank You forever
and praise Your Name with sincerity — the Almighty, Who is our deliverance and our help forever.
Blessed are You, Adonoy; Your Name is The Beneficent and You it is fitting to praise.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Thanksgiving'),
    ('6febd616-73d4-51e1-88fe-b41c07ea3210', 'transliteration', 'he', 'Modim anachnu lach
sha''atah hu Adonai Eloheinu v''Elohei avoteinu l''olam va''ed
Tzur chayeinu magein yish''einu atah hu l''dor vador
Nodeh l''cha un''sapeir t''hilatecha
al chayeinu ham''surim b''yadecha
v''al nishmoteinu hap''kudot lach
v''al nisecha sheb''chol yom imanu
v''al nifl''otecha v''tovotecha sheb''chol eit erev vavoker v''tzohorayim
Hatov ki lo chalu rachamecha
v''ham''racheim ki lo tamu chasadecha
mei''olam kivinu lach
V''al kulam yitbarach v''yitromam shimcha malkeinu tamid l''olam va''ed
V''chol hachayim yoducha selah
vihal''lu et shimcha be''emet ha''El y''shu''ateinu v''ezrateinu selah
Baruch atah Adonai hatov shimcha ul''cha na''eh l''hodot', 'singjam', null, null),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'original', 'he', 'לֹא־יִשָּׂא גוֹי אֶל־גּוֹי חֶרֶב
וְלֹא־יִלְמְדוּ עוֹד מִלְחָמָה', 'public_domain', 'Isaiah 2:4, Westminster Leningrad Codex (tanach.us)', 'https://www.sefaria.org/Isaiah.2.4'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'translation', 'en', 'Nation shall not lift up sword against nation,
Neither shall they learn war any more.', 'public_domain', 'Isaiah 2:4, The Holy Scriptures (JPS 1917)', 'https://www.sefaria.org/Isaiah.2.4'),
    ('d742ff6f-7154-5126-af2a-d951049679ce', 'transliteration', 'he', 'Lo yisa goy el goy cherev
v''lo yilm''du od milchamah', 'singjam', null, null),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'original', 'he', 'אֱלֹהַי נְצוֹר לְשׁוֹנִי מֵרָע
וּשְׂפָתַי מִדַּבֵּר מִרְמָה
וְלִמְקַלְלַי נַפְשִׁי תִדּוֹם
וְנַפְשִׁי כֶּעָפָר לַכֹּל תִּהְיֶה
פְּתַח לִבִּי בְּתוֹרָתֶךָ
וּבְמִצְוֹתֶיךָ תִּרְדֹּף נַפְשִׁי
וְכֹל הַחוֹשְׁבִים עָלַי רָעָה
מְהֵרָה הָפֵר עֲצָתָם וְקַלְקֵל מַחֲשַׁבְתָּם
עֲשֵׂה לְמַעַן שְׁמֶךָ
עֲשֵׂה לְמַעַן יְמִינֶךָ
עֲשֵׂה לְמַעַן קְדֻשָּׁתֶךָ
עֲשֵׂה לְמַעַן תּוֹרָתֶךָ
לְמַעַן יֵחָלְצוּן יְדִידֶיךָ הוֹשִׁיעָה יְמִינְךָ וַעֲנֵנִי', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Concluding_Passage'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'translation', 'en', 'My God, guard my tongue from evil
and my lips from speaking deceitfully.
May my soul be unresponsive to those who curse me;
and let my soul be like dust to all.
Open my heart to Your Torah
and let my soul pursue Your commandments.
And all who plan evil against me,
quickly annul their counsel and frustrate their intention.
Act for the sake of Your Name.
Act for the sake of Your right hand.
Act for the sake of Your holiness.
Act for the sake of Your Torah.
In order that Your loved ones be released, deliver [with] Your right hand and answer me.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Amidah,_Concluding_Passage'),
    ('e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'transliteration', 'he', 'Elohai n''tzor l''shoni meira
us''fatai midabeir mirmah
V''limkal''lai nafshi tidom
v''nafshi ke''afar lakol tihyeh
P''tach libi b''Toratecha
uv''mitzvotecha tirdof nafshi
V''chol hachosh''vim alai ra''ah
m''heirah hafeir atzatam v''kalkeil machashavtam
Aseih l''ma''an sh''mecha
aseih l''ma''an y''minecha
aseih l''ma''an k''dushatecha
aseih l''ma''an Toratecha
L''ma''an yeichal''tzun y''didecha hoshi''ah y''min''cha va''aneini', 'singjam', null, null),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'original', 'he', 'יִהְיוּ לְרָצוֹן אִמְרֵי־פִי וְהֶגְיוֹן לִבִּי לְפָנֶיךָ
יְהוָה צוּרִי וְגֹאֲלִי', 'public_domain', 'Psalm 19:15, Westminster Leningrad Codex (tanach.us)', 'https://www.sefaria.org/Psalms.19.15'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'translation', 'en', 'Let the words of my mouth and the meditation of my heart be acceptable before Thee,
O LORD, my Rock, and my Redeemer.', 'public_domain', 'Psalm 19:15, The Holy Scriptures (JPS 1917)', 'https://www.sefaria.org/Psalms.19.15'),
    ('2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'transliteration', 'he', 'Yihyu l''ratzon imrei fi v''hegyon libi l''fanecha
Adonai tzuri v''go''ali', 'singjam', null, null),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'original', 'he', 'מִי שֶׁבֵּרַךְ אֲבוֹתֵינוּ אַבְרָהָם יִצְחָק וְיַעֲקֹב
מֹשֶׁה וְאַהֲרֹן דָּוִד וּשְׁלֹמֹה
הוּא יְבָרֵךְ אֶת הַחוֹלֶה (פלוני בן פלונית)
בַּעֲבוּר שֶׁ(פלוני בן פלוני) נוֹדֵר צְדָקָה בַּעֲבוּרוֹ
בִּשְׂכַר זֶה הַקָּדוֹשׁ בָּרוּךְ הוּא יִמָּלֵא רַחֲמִים עָלָיו
לְהַחֲלִימוֹ וּלְרַפְּאֹתוֹ וּלְהַחֲזִיקוֹ וּלְהַחֲיוֹתוֹ
וְיִשְׁלַח לוֹ מְהֵרָה רְפוּאָה שְׁלֵמָה מִן הַשָּׁמַיִם
לִרְמַ״ח אֵבָרָיו וּשְׁסָ״ה גִּידָיו בְּתוֹךְ שְׁאָר חוֹלֵי יִשְׂרָאֵל
רְפוּאַת הַנֶּפֶשׁ וּרְפוּאַת הַגּוּף
שַׁבָּת הִיא מִלִּזְעוֹק וּרְפוּאָה קְרוֹבָה לָבוֹא
הַשְׁתָּא בַּעֲגָלָא וּבִזְמַן קָרִיב
וְנֹאמַר אָמֵן', 'public_domain', 'Daat Siddur Ashkenaz (Shabbat Torah reading, for the sick), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Shacharit,_Torah_Reading,_Reading_from_Sefer,_Mi_Sheberach,_For_Sickness_(includes_man_and_woman)'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'translation', 'en', 'May the one who blessed our ancestors — Abraham, Isaac, and Jacob,
Moses, and Aaron, David, and Solomon —
may God bless the sick
on behalf of a vow of tzedakah on their behalf,
with this reward may the Holy Blessed One be filled with compassion for him
to have pity on him and to heal him and to strengthen him and to give him life,
to send speedily complete healing from the heavens
to the 248 organs and 365 ligaments among all the sick of Israel,
a healing of spirit and a healing of body.
Shabbat prevents from crying out, may healing come near soon,
now and speedily, and in a time soon,
and let us say, Amen.', 'cc0', 'Sefaria Community Translation', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Shacharit,_Torah_Reading,_Reading_from_Sefer,_Mi_Sheberach,_For_Sickness_(includes_man_and_woman)'),
    ('312dcbe6-45a0-540b-8359-69376f4db641', 'transliteration', 'he', 'Mi shebeirach avoteinu Avraham Yitzchak v''Ya''akov
Moshe v''Aharon David uShlomo
hu y''vareich et hacholeh (ploni ben plonit)
ba''avur she(ploni ben ploni) noder tz''dakah ba''avuro
bis''char zeh haKadosh baruch hu yimalei rachamim alav
l''hachalimo ul''rap''oto ul''hachaziko ul''hachayoto
v''yishlach lo m''heirah r''fu''ah sh''leimah min hashamayim
lirmach eivarav ush''sah gidav b''toch sh''ar cholei Yisrael
r''fu''at hanefesh ur''fu''at haguf
Shabbat hi miliz''ok ur''fu''ah k''rovah lavo
hashta ba''agala uvizman kariv
v''nomar amen', 'singjam', null, null),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'original', 'he', 'אֵל נָא רְפָא נָא לָהּ', 'public_domain', 'Numbers 12:13, Westminster Leningrad Codex (tanach.us)', 'https://www.sefaria.org/Numbers.12.13'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'translation', 'en', 'Heal her now, O God, I beseech Thee.', 'public_domain', 'Numbers 12:13, The Holy Scriptures (JPS 1917)', 'https://www.sefaria.org/Numbers.12.13'),
    ('ee217d8a-3e54-5763-9d91-723871a86fdf', 'transliteration', 'he', 'El na r''fa na lah', 'singjam', null, null),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'original', 'he', 'עָלֵינוּ לְשַׁבֵּחַ לַאֲדוֹן הַכֹּל
לָתֵת גְּדֻלָּה לְיוֹצֵר בְּרֵאשִׁית
שֶׁלֹּא עָשָׂנוּ כְּגוֹיֵי הָאֲרָצוֹת
וְלֹא שָׂמָנוּ כְּמִשְׁפְּחוֹת הָאֲדָמָה
שֶׁלֹּא שָׂם חֶלְקֵנוּ כָּהֶם וְגוֹרָלֵנוּ כְּכָל הֲמוֹנָם
שֶׁהֵם מִשְׁתַּחֲוִים לָהֶבֶל וָרִיק וּמִתְפַּלְּלִים אֶל אֵל לֹא יוֹשִׁיעַ
וַאֲנַחְנוּ כּוֹרְעִים וּמִשְׁתַּחֲוִים וּמוֹדִים
לִפְנֵי מֶלֶךְ מַלְכֵי הַמְּלָכִים הַקָּדוֹשׁ בָּרוּךְ הוּא
שֶׁהוּא נוֹטֶה שָׁמַיִם וְיוֹסֵד אָרֶץ
וּמוֹשַׁב יְקָרוֹ בַּשָּׁמַיִם מִמַּעַל
וּשְׁכִינַת עֻזּוֹ בְּגָבְהֵי מְרוֹמִים
הוּא אֱלֹהֵינוּ אֵין עוֹד
אֱמֶת מַלְכֵּנוּ אֶפֶס זוּלָתוֹ
כַּכָּתוּב בְּתוֹרָתוֹ
וְיָדַעְתָּ הַיּוֹם וַהֲשֵׁבֹתָ אֶל לְבָבֶךָ
כִּי יְהֹוָה הוּא הָאֱלֹהִים בַּשָּׁמַיִם מִמַּעַל וְעַל הָאָרֶץ מִתָּחַת אֵין עוֹד

עַל כֵּן נְקַוֶּה לְךָ יְהֹוָה אֱלֹהֵינוּ לִרְאוֹת מְהֵרָה בְּתִפְאֶרֶת עֻזֶּךָ
לְהַעֲבִיר גִּלּוּלִים מִן הָאָרֶץ וְהָאֱלִילִים כָּרוֹת יִכָּרֵתוּן
לְתַקֵּן עוֹלָם בְּמַלְכוּת שַׁדַּי
וְכָל בְּנֵי בָשָׂר יִקְרְאוּ בִשְׁמֶךָ
לְהַפְנוֹת אֵלֶיךָ כָּל רִשְׁעֵי אָרֶץ
יַכִּירוּ וְיֵדְעוּ כָּל יוֹשְׁבֵי תֵבֵל
כִּי לְךָ תִכְרַע כָּל בֶּרֶךְ תִּשָּׁבַע כָּל לָשׁוֹן
לְפָנֶיךָ יְהֹוָה אֱלֹהֵינוּ יִכְרְעוּ וְיִפֹּלוּ
וְלִכְבוֹד שִׁמְךָ יְקָר יִתֵּנוּ
וִיקַבְּלוּ כֻלָּם אֶת עֹל מַלְכוּתֶךָ
וְתִמְלֹךְ עֲלֵיהֶם מְהֵרָה לְעוֹלָם וָעֶד
כִּי הַמַּלְכוּת שֶׁלְּךָ הִיא
וּלְעוֹלְמֵי עַד תִּמְלוֹךְ בְּכָבוֹד
כַּכָּתוּב בְּתוֹרָתֶךָ יְהֹוָה יִמְלֹךְ לְעֹלָם וָעֶד
וְנֶאֱמַר וְהָיָה יְהֹוָה לְמֶלֶךְ עַל כָּל הָאָרֶץ
בַּיּוֹם הַהוּא יִהְיֶה יְהֹוָה אֶחָד וּשְׁמוֹ אֶחָד', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Aleinu'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'translation', 'en', 'It is our obligation to praise the Master of all,
to ascribe greatness to the Creator of the [world in the] beginning:
that He has not made us like the nations of the lands,
and has not positioned us like the families of the earth;
that He has not assigned our portion like theirs, nor our lot like that of all their multitudes.
For they prostrate themselves to vanity and nothingness, and pray to a god that cannot deliver.
But we bow, prostrate ourselves, and offer thanks
before the Supreme King of Kings, the Holy One blessed is He,
Who spreads the heavens, and establishes the earth,
and the seat of His glory is in heaven above,
and the abode of His invincible might is in the loftiest heights.
He is our God, there is nothing else.
Our King is true, all else is insignificant,
as it is written in His Torah:
And You shall know this day and take into Your heart
that Adonoy is God in the heavens above and upon the earth below; there is nothing else.

We therefore put our hope in You, Adonoy our God, to soon behold the glory of Your might
in banishing idolatry from the earth, and the false gods will be utterly exterminated
to perfect the world as the kingdom of Shadai.
And all mankind will invoke Your Name,
to turn back to You, all the wicked of the earth.
They will realize and know, all the inhabitants of the world,
that to You, every knee must bend, every tongue must swear [allegiance to You].
Before You, Adonoy, our God, they will bow and prostrate themselves,
and to the glory of Your Name give honor.
And they will all accept [upon themselves] the yoke of Your kingdom,
and You will reign over them, soon, forever and ever.
For the kingdom is Yours,
and to all eternity You will reign in glory,
as it is written in Your Torah: Adonoy will reign forever and ever.
And it is said: And Adonoy will be King over the whole earth;
on that day Adonoy will be One and His Name One.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Shabbat,_Maariv,_Aleinu'),
    ('db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'transliteration', 'he', 'Aleinu l''shabei''ach la''adon hakol
lateit g''dulah l''yotzeir b''reishit
shelo asanu k''goyei ha''aratzot
v''lo samanu k''mishp''chot ha''adamah
shelo sam chelkeinu kahem v''goraleinu k''chol hamonam
Sheheim mishtachavim lahevel varik umitpal''lim el El lo yoshi''a
Va''anachnu kor''im umishtachavim umodim
lifnei melech malchei ham''lachim haKadosh baruch hu
Shehu noteh shamayim v''yoseid aretz
umoshav y''karo bashamayim mima''al
ush''chinat uzo b''gov''hei m''romim
Hu Eloheinu ein od
emet malkeinu efes zulato
kakatuv b''Torato
V''yadata hayom vahasheivota el l''vavecha
ki Adonai hu ha''Elohim bashamayim mima''al v''al ha''aretz mitachat ein od

Al kein n''kaveh l''cha Adonai Eloheinu lirot m''heirah b''tiferet uzecha
l''ha''avir gilulim min ha''aretz v''ha''elilim karot yikareitun
l''takein olam b''malchut Shaddai
v''chol b''nei vasar yikr''u vishmecha
l''hafnot eilecha kol rish''ei aretz
yakiru v''yeid''u kol yosh''vei teiveil
ki l''cha tichra kol berech tishava kol lashon
L''fanecha Adonai Eloheinu yichr''u v''yipolu
v''lichvod shimcha y''kar yiteinu
vikab''lu chulam et ol malchutecha
v''timloch aleihem m''heirah l''olam va''ed
Ki hamalchut shel''cha hi
ul''olmei ad timloch b''chavod
kakatuv b''Toratecha Adonai yimloch l''olam va''ed
V''ne''emar v''hayah Adonai l''melech al kol ha''aretz
bayom hahu yihyeh Adonai echad ush''mo echad', 'singjam', null, null),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'original', 'he', 'אֵין כֵּאלֹהֵינוּ
אֵין כַּאדוֹנֵנוּ
אֵין כְּמַלְכֵּנוּ
אֵין כְּמוֹשִׁיעֵנוּ

מִי כֵאלֹהֵינוּ
מִי כַאדוֹנֵנוּ
מִי כְמַלְכֵּנוּ
מִי כְמוֹשִׁיעֵנוּ

נוֹדֶה לֵאלֹהֵינוּ
נוֹדֶה לַאדוֹנֵנוּ
נוֹדֶה לְמַלְכֵּנוּ
נוֹדֶה לְמוֹשִׁיעֵנוּ

בָּרוּךְ אֱלֹהֵינוּ
בָּרוּךְ אֲדוֹנֵנוּ
בָּרוּךְ מַלְכֵּנוּ
בָּרוּךְ מוֹשִׁיעֵנוּ

אַתָּה הוּא אֱלֹהֵינוּ
אַתָּה הוּא אֲדוֹנֵנוּ
אַתָּה הוּא מַלְכֵּנוּ
אַתָּה הוּא מוֹשִׁיעֵנוּ', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Weekday,_Shacharit,_Concluding_Prayers,_Korbanot_(Israel),_Ein_Kelohenu'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'translation', 'en', 'There is none like our God.
There is none like our Master.
There is none like our King.
There is none like our Deliverer.

Who is like our God?
Who is like our Master?
Who is like our King?
Who is like our Deliverer?

Let us thank our God.
Let us thank our Master.
Let us thank our King.
Let us thank our deliverer.

Blessed is our God.
Blessed is our Master.
Blessed is our King.
Blessed is our Deliverer.

You are our God.
You are our Master.
You are our King.
You are our Deliverer.', 'cc_by', 'The Metsudah Siddur (1981), via Sefaria', 'https://www.sefaria.org/Siddur_Ashkenaz,_Weekday,_Shacharit,_Concluding_Prayers,_Korbanot_(Israel),_Ein_Kelohenu'),
    ('ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'transliteration', 'he', 'Ein keloheinu
ein kadoneinu
ein k''malkeinu
ein k''moshi''einu

Mi cheloheinu
mi chadoneinu
mi ch''malkeinu
mi ch''moshi''einu

Nodeh leloheinu
nodeh ladoneinu
nodeh l''malkeinu
nodeh l''moshi''einu

Baruch Eloheinu
baruch Adoneinu
baruch malkeinu
baruch moshi''einu

Atah hu Eloheinu
atah hu Adoneinu
atah hu malkeinu
atah hu moshi''einu', 'singjam', null, null)
  on conflict (text_id, kind, language) do nothing;

  insert into public.songs (id, title, display_artist, first_line, hook, text_id, card_line, year_written, year_written_precision, meter, tonality, vibe, notes, notes_source) values
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'Shabbat Candle Blessing', 'Abraham W. Binder', null, null, '5dc2976b-2615-56ba-8582-d292334e82f1', 'writers', null, 'exact', null, null, null, 'Abraham W. Binder (1895–1966), an American cantor-composer, wrote this melody for the blessing said over the Shabbat candles. The Milken Archive of Jewish Music lists it as “Kindling the Sabbath Lights,” and Jewish teaching guides describe it as the tune most commonly used for the candle blessing in American homes and congregations.', 'ai'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'Shabbat Candle Blessing', 'Sol Zim', null, null, '5dc2976b-2615-56ba-8582-d292334e82f1', 'writers', null, 'exact', null, null, null, 'Cantor Sol Zim, born in 1939 into a line of cantors and based in Queens, New York, wrote this setting of the blessing over the Shabbat candles. Zim recorded a good deal of Shabbat music for families, including the albums Shabbat Rock (1974) and Joy of Shabbos (1978), and Shireinu II prints his melody for the candle lighting.', 'ai'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'Kiddush', 'Louis Lewandowski', null, null, 'ab929c03-97fa-51f6-b6b2-5774b2f0e358', 'writers', null, 'exact', null, null, null, 'Louis Lewandowski (1821–1894), the Berlin synagogue composer whose melodies shaped Ashkenazi and Reform worship, wrote this setting of the Friday evening Kiddush over wine. It is one of several Lewandowski tunes still in everyday use alongside his Vayechulu and Tzaddik Katamar, and is sung both at the end of the service and at the Shabbat table.', 'ai'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'Candles, Kiddush, Challah, Honey', 'Charlie Kramer', null, null, null, 'writers', null, 'exact', null, null, null, 'Charlie Kramer, a Los Angeles songleader and singer-songwriter whose indie folk-rock draws on Jewish tradition, wrote this English children''s song walking through the Friday night table rituals. It appears in Shireinu II among the songs for welcoming Shabbat, and Kramer''s children''s songs are also published in The Complete Jewish Songbook for Children.', 'ai'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'Hinei Ma Tov', 'Elana Arian', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Elana Arian, a songwriter and Hebrew Union College faculty member, wrote this setting of Psalm 133:1. She recorded it on her album A Spark of Light, and the URJ included it on the compilation Ruach 5779: New Jewish Tunes, which brought it to Reform congregations and camps.', 'ai'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Hinei Ma Tov', 'Noah Aronson', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Noah Aronson, a composer and Jewish music educator, wrote this setting of Psalm 133:1, paired on record with his song “Light Up the World.” He recorded it on his album More Love with his Israeli band, and the URJ''s Ruach 5781: New Jewish Tunes compilation carried it to Reform congregations and camps.', 'ai'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'Hinei Ma Tov', 'Steve Dropkin, Marni Dropkin', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Steve and Marni Dropkin wrote this setting of Psalm 133:1, the verse about the goodness of people sitting together. Steve Dropkin is a composer and songleader whose music, including a nigun anthology, is published by Transcontinental Music, and Shireinu I prints this melody among the songs that open the Friday evening gathering.', 'ai'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'Hinei Ma Tov', 'David Ehrlich', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'David Ehrlich''s setting of Psalm 133:1 appears in Shireinu II among the songs for Kabbalat Panim, the informal welcome that opens a Friday evening service. The verse celebrates people gathering in unity, which is why so many congregations begin Shabbat with one of its many melodies.', 'ai'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'Hinei Ma Tov', 'Becky Mann', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Becky Mann''s setting of Psalm 133:1 appears in Shireinu II among the songs for Kabbalat Panim, the welcome that opens a Friday evening service. The verse celebrates people gathering together, and its many melodies are a common way for congregations and camps to begin Shabbat in song.', 'ai'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'Hinei Ma Tov', 'Jay Rapoport', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Jay Rapoport, a Chicago children''s music artist who performs as Ruach Rock and leads lifelong learning at Temple Sholom of Chicago, wrote this setting of Psalm 133:1. His song “We Are Together” sets the verse, and a 2022 recording featured singers and cantors from Jewish Rock Radio''s Chicago Sings group.', 'ai'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'Hinei Ma Tov', 'Rick Recht, Emily Luhrs', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Rick Recht, the St. Louis-born Jewish rock musician behind Jewish Rock Radio, wrote this setting of Psalm 133:1 with Emily Luhrs. Shireinu II prints it among the Kabbalat Panim songs that open Friday evening, alongside Recht''s other Shabbat melodies sung in Reform congregations and camps.', 'ai'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'Hinei Ma Tov', 'Traditional', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'One of two traditional melodies for Psalm 133:1 that Shireinu I prints side by side, both passed on orally rather than credited to a composer. Folk tunes for the verse are sung at Shabbat tables, in synagogue and at camps, and several are also used for Israeli folk dances.', 'ai'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'Hinei Ma Tov', 'Traditional Middle Eastern', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'A Middle Eastern Jewish melody for Psalm 133:1, printed in Shireinu II among the Kabbalat Panim songs that welcome Shabbat. It brings a Mizrahi sound to a verse that Ashkenazi and Reform congregations usually sing to Israeli or camp tunes, and like other traditional melodies it has no credited composer.', 'ai'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'Hinei Ma Tov', 'Traditional Turkish', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Shireinu II sets Psalm 133:1 to a traditional Turkish melody from the Sufi repertoire, one of several tunes it borrows from neighbouring traditions. Jewish communities in the Ottoman world often sang Hebrew texts to the art and devotional melodies around them, and this setting follows that practice.', 'ai'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'Hinei Ma Tov', 'Steven Wynbrandt', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Steven Wynbrandt''s setting of Psalm 133:1 is printed in Shireinu II among the Kabbalat Panim songs that open a Friday evening service. A CCAR Press biography lists a “Hineh Mah Tov” among the works its subject published with Transcontinental Music, alongside “The Travelers'' Prayer” and “Shalom Rav.”', 'ai'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'Hinei Ma Tov', 'Doni Zasloff, Eric Lindberg', null, null, '5fd5472a-135d-4c27-b670-3a996eceee46', 'writers', null, 'exact', null, null, null, 'Doni Zasloff (Mama Doni) and her husband Eric Lindberg, who later formed the bluegrass band Nefesh Mountain, wrote this setting of Psalm 133:1 during their years making Jewish family music. A Mama Doni Band “Hinei Mah Tov” track is listed in a Jewish library CD catalogue, and Shireinu II prints the melody for Kabbalat Panim.', 'ai'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'Ma Yafeh Hayom', 'Issachar Miron', null, null, null, 'writers', null, 'exact', null, null, null, 'A short Hebrew song greeting Shabbat that Shireinu I credits to Issachar Miron, the Israeli-American composer of “Tzena, Tzena, Tzena,” with words credited to S. Halfi. It is sung as a simple round-the-table welcome, and the singer Orit Perlman recorded it on her 2020 album Tfilotai.', 'ai'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'Yedid Nefesh', 'Craig Taubman', null, null, '94d68f99-5253-40da-96a7-e52394a3a033', 'writers', 2006, 'circa', null, null, null, 'Craig Taubman, the Los Angeles songwriter behind the Friday Night Live services, wrote this setting of the piyyut attributed to Elazar Azikri. He recorded it on The Shabbat Lounge (2006) and again on Holy Ground (2009), and Shireinu II prints it for the opening of Friday evening.', 'ai'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'Yedid Nefesh', 'Traditional Chasidic', null, null, '94d68f99-5253-40da-96a7-e52394a3a033', 'writers', null, 'exact', null, null, null, 'A Chasidic melody for the piyyut attributed to the 16th-century Safed kabbalist Elazar Azikri, printed in Shireinu II. Among Chasidim the poem is sung before Kabbalat Shabbat and at the third Shabbat meal, and many courts have their own tunes for it, passed on orally.', 'ai'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Bo''i Kallah', 'Aviva Chernick, Joel Schwartz', null, null, 'f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'writers', null, 'exact', null, null, null, 'Aviva Chernick and Joel Schwartz set the closing stanza of Lecha Dodi, the verse sung as the congregation turns to welcome the Sabbath bride. Chernick recorded it on her album When I Arrived You Were Already There, and the URJ''s Ruach 5773: New Jewish Tunes compilation brought it to Reform congregations.', 'ai'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'Dodi Li', 'Nira Chen', null, null, 'dc8a6319-24e9-543c-a724-b863ae7e308d', 'writers', 1948, 'exact', null, null, null, 'Nira Chen (1924–2006) set these verses from the Song of Songs in 1948, and the song became a staple of Israeli folk singing and folk dance. Choral arrangements such as Joshua Jacobson''s (1993) keep it in concert use, and Reform congregations sing it as part of the Song of Songs imagery that surrounds Kabbalat Shabbat.', 'ai'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'Dodi Li', 'Debbie Friedman', null, null, 'dc8a6319-24e9-543c-a724-b863ae7e308d', 'writers', null, 'exact', null, null, null, 'Debbie Friedman''s setting of verses from the Song of Songs appears in Shireinu I next to Nira Chen''s older Israeli melody. Friedman sang it in a medley on Debbie Friedman at Carnegie Hall, the two-record set from her 1995 concert marking 25 years of performing, released in 1996.', 'ai'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'Dodi Li', 'Steven Sher', null, null, 'dc8a6319-24e9-543c-a724-b863ae7e308d', 'writers', null, 'exact', null, null, null, 'Steven Sher''s setting of verses from the Song of Songs is one of three melodies for these words that Shireinu I prints for the welcome before Friday evening services. The poem''s imagery of a beloved bride is the same that Lecha Dodi draws on for greeting Shabbat.', 'ai'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'Ki Eshmerah Shabbat', 'Traditional Iraqi', null, null, 'dca23fc6-7477-552e-a181-d5b34a806a7a', 'writers', null, 'exact', null, null, null, 'An Iraqi Jewish melody for Abraham ibn Ezra''s 12th-century Shabbat poem. Among Baghdadi Jews the words were sung to the folk tune “Balini-b Balwa,” a variant of the melody family that includes “Fog al-Nakhal,” and the poem, once a Friday night song, is now usually sung at the Shabbat midday meal.', 'ai'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'Eleh Chamdah Libi', 'Noah Aronson', null, null, '67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'writers', null, 'exact', null, null, null, 'Noah Aronson set this line from the Yedid Nefesh piyyut, the poem''s plea for closeness with God, as a short song of its own. He recorded it with his band at Keep the Edge studios in Quincy, Massachusetts, and has led it at Reform congregations and camp Shabbat services.', 'ai'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'Eleh Chamdah Libi', 'Traditional Chasidic', null, null, '67cca4ef-1e6c-5e59-85b9-9de01c03a447', 'writers', null, 'exact', null, null, null, 'A Chasidic melody for the closing line of a stanza of Yedid Nefesh, sung on its own as a short devotional song. Chasidic communities often take a single line of a piyyut and repeat it to a tune, and Shireinu I prints this one for the welcome before Friday evening services.', 'ai'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'Lechu Neranenah', 'Ken Chasen, Yoshi Zweiback', null, null, 'a91a2beb-4e28-51a6-8a74-891ae7652f16', 'writers', null, 'exact', null, null, null, 'Rabbi Ken Chasen, senior rabbi of Leo Baeck Temple in Los Angeles, and Yoshi Zweiback set the opening verses of Psalms 95 and 96, which begin the Kabbalat Shabbat psalms. Shireinu II prints it as the call to sing that starts the Friday evening service.', 'ai'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'Lechu Neranenah', 'Mayta Cohen', null, null, 'a91a2beb-4e28-51a6-8a74-891ae7652f16', 'writers', null, 'exact', null, null, null, 'Mayta Cohen''s setting of Psalm 95:1–2 opens the Kabbalat Shabbat psalms in Shireinu II. These verses call the congregation to sing and are the first words of the service in most rites, so each community tends to keep a favourite melody for them.', 'ai'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'Lechu Neranenah', 'Yosef Goldman', null, null, 'a91a2beb-4e28-51a6-8a74-891ae7652f16', 'writers', null, 'exact', null, null, null, 'Yosef Goldman, a rabbi and composer, set Psalm 95:1–3 as “Lechu” and recorded it on his album Open My Heart. Shireinu II prints it to open the Kabbalat Shabbat psalms, part of a wave of newer prayer melodies from independent minyanim and rabbinical-school songwriters.', 'ai'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'Lechu Neranenah', 'Reuven Sirotkin', null, null, 'a91a2beb-4e28-51a6-8a74-891ae7652f16', 'writers', null, 'exact', null, null, null, 'Reuven Sirotkin''s melody for Psalm 95:1–2 is printed in Shireinu I at the start of the Kabbalat Shabbat psalms. These verses, a call to sing and shout for joy, open the Friday evening service in most rites and have drawn many settings.', 'ai'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'Nekadmah Fanav', 'Netanel Goldberg', null, null, '7aaa3ad8-50d9-5489-afb3-da3b9789c884', 'writers', null, 'exact', null, null, null, 'Netanel Goldberg set Psalm 95:2, the verse about coming before God with thanksgiving, as a short song of its own. Goldberg is credited among the musicians in Nava Tehila''s Jerusalem collection of Kabbalat Shabbat melodies, and Shireinu II prints this setting in the Kabbalat Shabbat section.', 'ai'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'Shiru L''Adonai Shir Chadash', 'Julie Silver', null, null, 'efbada67-cafb-533e-a5a0-04c5656c8b52', 'writers', 1994, 'circa', null, null, null, 'Julie Silver set Psalm 96:1 as “Shir Chadash” and recorded it on her album Walk With Me (1994). It was later included on American Jewish Summer: Songs of the Jewish Youth Camping Movement, a sign of how widely it spread through Reform camps and youth groups.', 'ai'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'Shiru L''Adonai Shir Chadash', 'Craig Taubman', null, null, 'efbada67-cafb-533e-a5a0-04c5656c8b52', 'writers', 1996, 'circa', null, null, null, 'Craig Taubman set Psalm 96:1 together with lines from Pirkei Avot as “Shir Chadash,” recording it on Voice of the Spirit (1996) and again on Yad B''yad: Hand in Hand. Shireinu I prints it in the Kabbalat Shabbat psalms, a few years before Taubman''s Friday Night Live services spread his melodies widely.', 'ai'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'Shiru L''Adonai', 'Shani Ben-Or, Boaz Dorot', null, null, 'efbada67-cafb-533e-a5a0-04c5656c8b52', 'writers', null, 'exact', null, null, null, 'Rabbi Cantor Shani Ben-Or wrote this setting of Psalm 96:1–4 with Boaz Dorot and Neta Rosner-Wachs, her colleagues in the Niggunim Ensemble. Ben-Or has described on a Central Synagogue podcast how the ensemble made its own version of the psalm, taking its call for a new song literally.', 'ai'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'Shiru L''Adonai', 'Yishai Holander', null, null, 'efbada67-cafb-533e-a5a0-04c5656c8b52', 'writers', null, 'exact', null, null, null, 'Yishai Holander''s setting of Psalm 96:1–2 is printed in Shireinu I among the Kabbalat Shabbat psalms. Psalm 96 is the second of the six psalms that open the Friday evening service, and its call to sing a new song to God has inspired many melodies.', 'ai'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'Shiru L''Adonai', 'Neil F. Neimark, Artie Gumer', null, null, 'efbada67-cafb-533e-a5a0-04c5656c8b52', 'writers', null, 'exact', null, null, null, 'Neil F. Neimark and Artie Gumer wrote this setting of Psalm 96:1–2, printed in Shireinu I among the Kabbalat Shabbat psalms. The psalm is the second of six that open the Friday evening service, and its opening call to sing a new song is a favourite text for new melodies.', 'ai'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'Shiru Shir', 'Faith Rogow', null, null, null, 'writers', null, 'exact', null, null, null, 'Faith Rogow, a historian of the National Council of Jewish Women who also composes and performs original Jewish feminist music, wrote this short song drawing on Psalm 96:1. Shireinu I prints it among the Kabbalat Shabbat psalms, and its words should be checked against the score.', 'ai'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'Yismechu Hashamayim', 'Craig Taubman', null, null, '97e08503-e61b-5792-b2fb-0847c37a81d5', 'writers', 2009, 'circa', null, null, null, 'Craig Taubman set Psalm 96:11, where heaven, earth and sea are called to rejoice, as “Yismechu” and recorded it on Holy Ground (2009), later collected on 36 Years in Song. Shireinu II prints it in the Kabbalat Shabbat psalms, where his Friday Night Live services had already made his melodies familiar.', 'ai'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'Yismechu Hashamayim', 'Traditional Chasidic', null, null, '97e08503-e61b-5792-b2fb-0847c37a81d5', 'writers', null, 'exact', null, null, null, 'A Chasidic melody for Psalm 96:11. The best-known Chasidic tune for this verse, sung far beyond Chasidic circles including in non-Orthodox synagogues, is attributed to the first Pittsburgher Rebbe, Yosef Leifer (1891–1966), who composed it in the United States.', 'ai'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'Let the Heavens Be Glad', 'Robert Weinberg', null, null, null, 'writers', null, 'exact', null, null, null, 'Robert Weinberg''s English song draws on Psalm 96:11 together with lines from Psalm 133, Leviticus 25:10 and Joel 3:1, linking the rejoicing of creation with liberty and renewal. Shireinu I prints it among the Kabbalat Shabbat psalms as an English companion to the Hebrew settings of Yismechu.', 'ai'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'Let the Rivers', 'Wally Schachet-Briskin', null, null, null, 'writers', null, 'exact', null, null, null, 'Wally Schachet-Briskin''s English song draws on Psalm 96:11 and Psalm 98:7–9, where the sea roars and the rivers clap their hands. Shireinu I prints it among the Kabbalat Shabbat psalms, giving an English way into the psalms'' picture of all creation greeting God.', 'ai'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'Ya''aloz Sadai', 'Yoel Sykes, Navot Ben Barak', null, null, '08be443b-02f0-5291-978b-daa2e333e200', 'writers', null, 'exact', null, null, null, 'Yoel Sykes and Navot Ben Barak of Nava Tehila, the Jerusalem Jewish renewal community, set Psalm 96:12, where the fields and trees sing for joy. Nava Tehila recorded it on the album Havayah and teaches it in its Kabbalat Shabbat melody library.', 'ai'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'Or Zarua', 'Jeff Klepper', null, null, '475df616-b281-5f06-bcdd-690a5ffacc46', 'writers', null, 'exact', null, null, null, 'Jeff Klepper, cantor and co-founder of the duo Kol B''Seder, set Psalm 97:11, the verse that light is sown for the righteous. Shireinu I prints it in the Kabbalat Shabbat psalms, alongside the many Klepper melodies that spread through Reform camps and congregations from the 1970s on.', 'ai'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'Or Zarua', 'Dan Nichols', null, null, '475df616-b281-5f06-bcdd-690a5ffacc46', 'writers', 2004, 'circa', null, null, null, 'Dan Nichols set Psalm 97:11 and recorded it with his band Eighteen on My Heart Is in the East (2004); it reappeared on the greatest-hits set 18 on 18 (2010). The song became a Reform camp and youth-group favourite, sung at song sessions as well as in the Friday evening psalms.', 'ai'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'Or Zarua', 'Rick Recht', null, null, '475df616-b281-5f06-bcdd-690a5ffacc46', 'writers', 2009, 'circa', null, null, 'Ballad', 'Rick Recht set Psalm 97:11–12 and recorded it on Simply Shabbat (2009), an album of his melodies for the Friday evening service. Recht''s songs are widely used in Shabbat services and camp worship, and Shireinu II prints this one among the Kabbalat Shabbat psalms.', 'ai'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'Or Zarua', 'Traditional Chasidic', null, null, '475df616-b281-5f06-bcdd-690a5ffacc46', 'writers', null, 'exact', null, null, null, 'A Chasidic melody for Psalm 97:11–12, the verses about light sown for the righteous and joy for the upright in heart. Shireinu II prints it in the Kabbalat Shabbat psalms, where Chasidic tunes for single verses are often repeated and built up by the congregation.', 'ai'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'Hari''u', 'Rina Epstein', null, null, '6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'writers', null, 'exact', null, null, null, 'Rina Epstein''s setting of Psalm 98:4–5, the call to shout for joy and sing with the lyre, is printed in Shireinu II in the Kabbalat Shabbat psalms. Psalm 98 is the fourth of the six psalms that open the Friday evening service.', 'ai'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'Hari''u', 'Leon Sher', null, null, '6fd5798d-fcd2-58b9-961a-f6e0bdad74a3', 'writers', null, 'exact', null, null, null, 'Leon Sher''s setting joins Psalm 98:4, the call to shout for joy to God, with Psalm 100:5 on God''s lasting goodness. Shireinu I prints it among the Kabbalat Shabbat psalms, where Psalm 98 is the fourth of the six psalms that open the service.', 'ai'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'Zamru L''Adonai', 'Noah Aronson', null, null, 'f870ecce-65c0-5279-b981-16351c01ad66', 'writers', null, 'exact', null, null, null, 'Noah Aronson''s setting of Psalm 98:5–9, where the sea, the rivers and the hills join the music, is printed in Shireinu II in the Kabbalat Shabbat psalms. Aronson''s melodies circulate through URJ Ruach compilations and Reform camps.', 'ai'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'Zamru L''Adonai', 'Suki Berry', null, null, 'f870ecce-65c0-5279-b981-16351c01ad66', 'writers', null, 'exact', null, null, null, 'Suki Berry''s setting of Psalm 98:5–9 is printed in Shireinu II, which spells the divine name “Adoshem” in this song so the name is not pronounced outside prayer. The verses picture the sea, rivers and mountains joining in praise.', 'ai'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'Zamru L''Adonai', 'Micha Biton', null, null, 'f870ecce-65c0-5279-b981-16351c01ad66', 'writers', null, 'exact', null, null, null, 'Micha Biton''s setting of Psalm 98:5, the call to sing to God with the lyre, is printed in Shireinu II in the Kabbalat Shabbat psalms. Psalm 98 is the fourth of the six psalms that open the Friday evening service, and single verses like this often become songs of their own.', 'ai'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'Romemu', 'Joshua C. Cohen', null, null, 'b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'writers', null, 'exact', null, null, null, 'Joshua C. Cohen''s setting of Psalm 99:9, the call to exalt God and bow at the holy mountain, is printed in Shireinu II among the Kabbalat Shabbat psalms. Psalm 99 is the fifth of the six psalms that open the Friday evening service.', 'ai'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'Romemu', 'Craig Taubman', null, null, 'b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'writers', null, 'exact', null, null, null, 'One of two melodies Craig Taubman wrote for Psalm 99:9, both printed in Shireinu I. Taubman recorded a “Romemu” on Friday Night Live (1999), the album of the Los Angeles Shabbat service that spread his music nationally, and other “Romemu” recordings appear on How Good (2010) and We Were as Dreamers.', 'ai'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'Romemu', 'Michel Twerski', null, null, 'b1445b6a-a4c5-5c7f-af0a-b4c48735a2f0', 'writers', null, 'exact', null, null, null, 'Rabbi Michel Twerski, longtime leader of Congregation Beth Jehudah in Milwaukee and a descendant of the Hornosteipel Chasidic dynasty, wrote this melody for Psalm 99:9. He has written close to 100 songs since 1959, some later performed by the Milwaukee Symphony Orchestra, and recorded this one as “Romimu.”', 'ai'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'Adonai Oz', 'Jeff Klepper, Dan Freelander', null, null, 'da228fc6-0b76-570d-bf69-a19447098dc9', 'writers', null, 'exact', null, null, null, 'Jeff Klepper and Dan Freelander, who formed the duo Kol B''Seder in 1972, set Psalm 29:11, the prayer that God give the people strength and bless them with peace. Kol B''Seder recorded it on Snapshots: The Best of Kol B''Seder, and an SATB arrangement appears in Kol B''Seder for Choir.', 'ai'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'Adonai Oz', 'Daphna Rosenberg, Yoel Sykes', null, null, 'da228fc6-0b76-570d-bf69-a19447098dc9', 'writers', null, 'exact', null, null, null, 'Daphna Rosenberg and Yoel Sykes of Nava Tehila, the Jerusalem community known for its Kabbalat Shabbat melodies, set Psalm 29:11, the closing verse of the psalm that ends the six Kabbalat Shabbat psalms. Nava Tehila teaches it in its online melody library for Psalm 29.', 'ai'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'Lecha Dodi', 'Elana Arian', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', 2019, 'circa', null, null, null, 'Elana Arian, a New York songwriter and prayer leader in the Reform movement, set the Kabbalat Shabbat poem for guitar-led congregational singing. Her recording appeared on her 2019 album A Spark of Light, produced by Joel Eglash, and Transcontinental Music publishes the score separately as well as in Shireinu II.', 'ai'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'Lecha Dodi', 'Aaron Bensoussan', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', 1990, 'exact', null, null, null, 'Cantor Aaron Bensoussan wrote this setting in 1990, one of his first compositions, drawing on the vocal ornaments of his Moroccan tradition between chantlike passages. Its refrain is now sung in both Ashkenazi and Sephardi synagogues, and it recurs in URJ Biennial songbooks and the Kol Han''shamah Band collection. The Milken Archive recorded him singing it in London in 1999.', 'ai'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'Lecha Dodi', 'Debbie Friedman', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', 1972, 'circa', null, null, null, 'Debbie Friedman''s guitar setting came from her first album, Sing Unto God, a Friday evening service she wrote for youth worship in the early 1970s. Set for folk guitar rather than choir and organ, it stood apart from the through-composed choral settings Reform congregations were then singing, and it spread through NFTY and the Reform camps.', 'ai'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'Lecha Dodi', 'Michael Isaacson', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Michael Isaacson, an American composer of Reform synagogue music, set the Kabbalat Shabbat poem for voice and keyboard as part of his larger Shabbat services. Transcontinental Music publishes his L''chah Dodi settings in the Michael Isaacson Songbook, and Shireinu I carries one of them in a unison version for congregational singing.', 'ai'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'Lecha Dodi', 'Kol Han''shamah Synagogue (Jerusalem)', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'A melody credited to the congregation of Kol HaNeshama, the Reform synagogue in Jerusalem''s Baka neighbourhood, rather than to a named composer. Transcontinental Music printed it in its Shabbat Anthology Volume III and in the 2005 URJ Biennial songbook, which carried it to North American Reform congregations.', 'ai'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'Lecha Dodi', 'Moshe Laufer', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Moshe Laufer is an Israeli composer, arranger and conductor of Hasidic music, known for his work with singers such as Avraham Fried. His Lecha Dodi brings that Hasidic pop style to the Friday night poem, and Shireinu II includes it among the newer Israeli settings now sung in Reform congregations.', 'ai'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'Lecha Dodi', 'Sheldon Low', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Sheldon Low is an American singer-songwriter and Reform worship leader who performs widely at synagogues, camps and URJ gatherings. His Lecha Dodi is a guitar-led congregational setting of the Kabbalat Shabbat poem, published in Shireinu II.', 'ai'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'Lecha Dodi', 'Rick Recht', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Rick Recht, the St. Louis musician who helped start Jewish rock in the early 2000s and founded Jewish Rock Radio, wrote this setting of the Kabbalat Shabbat poem for congregational singing. Shireinu II publishes it, and a lead sheet with chords circulates under his name.', 'ai'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'Lecha Dodi', 'Abie Rotenberg', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Abie Rotenberg, the Toronto Orthodox composer behind the D''veykus and Journeys albums, wrote this melody for the Friday night poem. His tunes travelled from Orthodox day schools and summer camps into other movements, and Shireinu I includes this one in its Kabbalat Shabbat section.', 'ai'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'Lecha Dodi', 'Shaul Yedidya Taub', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Rabbi Shaul Yedidya Elazar Taub (1886–1947), the second Modzhitzer Rebbe, was one of the most prolific Hasidic composers, and Modzhitz melodies are still collected and sung today. His Lecha Dodi comes from that court repertoire; Shireinu II prints it for congregations outside the Hasidic world.', 'ai'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'Lecha Dodi', 'Traditional Abayudaya', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'The Abayudaya, the Jewish community of eastern Uganda, sing Lecha Dodi to their own melodies, shaped by Luganda, which often adds a vowel to the end of Hebrew words. These tunes spread to North American congregations after Gershom Sizomu, the community''s leader, came to study at Hebrew Union College in 2001.', 'ai'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'Lecha Dodi', 'Traditional Ashkenazi', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'The traditional Ashkenazi melody for the Friday night poem, sung from older Ashkenazi synagogue practice rather than credited to a composer. Shireinu II prints it as “Traditional Ashkenaz”, and Transcontinental also includes a traditional Ashkenazi L''chah Dodi in its Shabbat Anthology Volume III.', 'ai'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'Lecha Dodi', 'Traditional Chasidic', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Breslov Hasidim sing Lecha Dodi to a niggun often attributed to Rabbi Nachman of Breslov, though some say it was a Shabbat table tune only later fitted to the poem. The Breslov Research Institute recorded it in 1986, and clarinettist Andy Statman''s “Breslever Lecha Dodi” brought it to a wider audience.', 'ai'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'Lecha Dodi', 'Traditional Sephardic', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'A traditional Sephardic melody for the Friday night poem, sung in Sephardi congregations rather than credited to a composer. Shireinu I prints it for Reform congregations, which often pair a Sephardic tune with Ashkenazi or newer melodies across the poem''s nine verses.', 'ai'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'Lecha Dodi', 'Josh Warshawsky', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Rabbi Josh Warshawsky, a Conservative-trained composer and prayer leader, has written more than one Lecha Dodi; his “Lecha Dodi (Hachamah)” has been taken up widely in Conservative and Reform worship. He releases his settings through his Chaverai Nevarech albums and videos, and Shireinu II includes his Lecha Dodi.', 'ai'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'Lecha Dodi', 'Joey Weisenberg', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Joey Weisenberg, founder of Hadar''s Rising Song Institute, writes melodies meant to be picked up by ear and sung in harmony by a whole room. His Lecha Dodi follows that approach, and Shireinu II includes it among the newer Kabbalat Shabbat settings.', 'ai'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'Lecha Dodi', 'Mordechai Zeira', null, null, '212d4917-2adc-47d4-9fc4-38fbdd11896c', 'writers', null, 'exact', null, null, null, 'Mordechai Zeira, the Kyiv-born Israeli songwriter of the pre-state and early state years, composed this melody for the Friday night poem. The Reform movement''s Gates of Song printed it in 1987, and it is still often paired with a folk tune for the other verses.', 'ai'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'Bo''i Kallah', 'Lior Ben-Hur', null, null, 'f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'writers', null, 'exact', null, null, null, 'Lior Ben-Hur, an Israeli-born musician who leads the San Francisco band Sol Tevél, set the last stanza of Lecha Dodi under the title Iraqi Jews use for the poem, honouring Iraqi Jewish heritage. A 2013 Algemeiner feature covered Sol Tevél''s version, and Shireinu II prints it for Kabbalat Shabbat.', 'ai'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'Bo''i Kallah', 'Moshe Shur', null, null, 'f61f544c-4889-5ff8-8ca1-03b593e0d2f9', 'writers', null, 'exact', null, null, null, 'Rabbi Moshe Shur, a musician who has recorded several albums, including A Shur Thing with his sons, and teaches history at Queens College, wrote this melody for the closing stanza of Lecha Dodi. Shireinu I prints it in the Kabbalat Shabbat section, where the stanza greets the Sabbath bride.', 'ai'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'Mizmor Shir L''Yom HaShabbat', 'Kayla Dinis', null, null, 'd8c1cf4d-e76e-515b-8e9b-30d680232137', 'writers', null, 'exact', null, null, null, 'Kayla Dinis''s setting of the opening and closing verses of Psalm 92, the psalm for the Sabbath day sung in Kabbalat Shabbat. Shireinu II prints it as a congregational melody joining verses 1–3 with verses 13–16.', 'ai'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'Mizmor Shir L''Yom HaShabbat', 'Daphna Rosenberg', 'Mizmor shir l''yom haShabbat', null, 'd8c1cf4d-e76e-515b-8e9b-30d680232137', 'writers', null, 'exact', null, null, null, 'Daphna Rosenberg, a lead prayer leader of the Nava Tehila Jewish Renewal community in Jerusalem, wrote this melody for the first verses of Psalm 92. It is one of Nava Tehila''s settings of the psalm, shared through its online song library, which credits a recording from the 2009 Kallah conference in Ohio.', 'ai'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'Mizmor Shir L''Yom HaShabbat', 'Traditional', null, null, 'd8c1cf4d-e76e-515b-8e9b-30d680232137', 'writers', null, 'exact', null, null, null, 'A traditional melody for the opening verses of Psalm 92, the psalm for the Sabbath day that closes the Kabbalat Shabbat psalms. Shireinu volume I prints it without a composer credit for congregational singing of verses 1–6, the part of the psalm that praises God with the lute and harp in the morning and evening.', 'ai'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'Mekom Binah', 'Deborah Sacks Mintz', null, null, null, 'writers', null, 'exact', null, null, null, 'Deborah Sacks Mintz, Hadar''s Director of Tefillah and Music and a rabbi ordained at the Jewish Theological Seminary, wrote the melody. It pairs Job''s question about where understanding is found (Job 28) with the opening of Psalm 92, and sits in Shireinu''s Kabbalat Shabbat section before the Shabbat psalm.', 'ai'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'Tov L''hodot', 'Yosef Aisenstark', null, null, 'b80bf788-8575-5e51-bc86-079abef11ce3', 'writers', null, 'exact', null, null, null, 'Yosef Aisenstark''s melody sets the second and third verses of Psalm 92, the psalm for the Shabbat day, which the Kabbalat Shabbat service reaches just before Lecha Dodi''s close. Shireinu volume II prints it among several settings of the same two verses, alongside melodies by Kol B''Seder and the Nava Tehila community.', 'ai'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'Tov L''hodot', 'Ken Chasen, Yoshi Zweiback', null, null, 'b80bf788-8575-5e51-bc86-079abef11ce3', 'writers', null, 'exact', null, null, null, 'Rabbis Ken Chasen and Yoshi Zweiback wrote the melody; with Steve Brodsky they perform as the trio Mah Tovu, and Chasen has been senior rabbi of Leo Baeck Temple in Los Angeles since 2003. The setting of Psalm 92:2–3 appears on Congregation Shaaray Tefila''s album Kol HaMakom, credited to both rabbis.', 'ai'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'Tov L''hodot', 'Ilan Glazer', null, null, 'b80bf788-8575-5e51-bc86-079abef11ce3', 'writers', null, 'exact', null, null, null, 'Ilan Glazer wrote the melody for the Nava Tehila community, the Jewish Renewal congregation in Jerusalem whose chant-based Kabbalat Shabbat draws many settings of Psalm 92. Nava Tehila''s music library lists it as one of its melodies for the psalm, setting verses 2–3, with chords and sheet music for leaders.', 'ai'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'Tov L''hodot', 'Jeff Klepper, Dan Freelander', null, null, 'b80bf788-8575-5e51-bc86-079abef11ce3', 'writers', null, 'exact', null, null, null, 'Jeff Klepper and Dan Freelander wrote the melody in Kol B''Seder''s early years, when the duo played youth group and college events and wrote “Lo Alecha,” “V''yashvu Ish” and “Modeh Ani.” It is on Snapshots: The Best of Kol B''Seder (2004) and in the duo''s complete anthology from Transcontinental Music.', 'ai'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'Ma Gadlu', 'Shefa Gold', null, null, '96001b86-6c2b-5d57-b38a-572425004049', 'writers', null, 'exact', null, null, null, 'Rabbi Shefa Gold, a leading teacher of Hebrew chant in the Jewish Renewal movement, wrote the melody on a single verse of Psalm 92 marvelling at the greatness of God''s works. Her chants are short phrases repeated many times, and are collected in The Magic of Hebrew Chant (2013).', 'ai'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'Ma Gadlu', 'Michael Isaacson', null, null, '96001b86-6c2b-5d57-b38a-572425004049', 'writers', null, 'exact', null, null, null, 'Michael Isaacson, the American composer of synagogue and concert music, wrote the setting of Psalm 92:6–7, the verses on the depth of God''s thoughts. Shireinu volume I prints it in the Kabbalat Shabbat section, beside his Lecha Dodi, as part of the psalm for the Shabbat day.', 'ai'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'Tzadik Katamar', 'Louis Lewandowski', null, null, '26ccb4cb-c58b-56fa-b55c-236a7108e434', 'writers', null, 'exact', null, null, null, 'Louis Lewandowski (1821–1894), music director of Berlin''s New Synagogue, set the closing verses of Psalm 92 for choir and congregation. His setting is still sung across Europe and America and by youth choirs; HaZamir performed it at its 2015 gala concert. A separate setting of the same verses is by his pupil Emanuel Kirschner.', 'ai'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'Tzadik Katamar', 'Amitai Neeman', null, null, '26ccb4cb-c58b-56fa-b55c-236a7108e434', 'writers', null, 'exact', null, null, null, 'Amitai Neeman (1926–2005), one of Israel''s early songwriters and a well-known accordionist, wrote the melody to Psalm 92:13–16. It spread through Israeli folk dancing: Yonatan Gabay set a circle dance to it in 1965, still taught in folk dance groups, and Reform congregations sing it in Kabbalat Shabbat.', 'ai'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'Adonai Malach', 'Alberto (Ze''ev) Malbergier', null, null, '4e936387-8aa5-5cce-b214-069bd0cca3a3', 'writers', null, 'exact', null, null, null, 'Alberto (Ze''ev) Malbergier''s melody sets all of Psalm 93, the short psalm of God''s kingship that follows Psalm 92 in the Kabbalat Shabbat service. Shireinu volume II prints it in its Kabbalat Shabbat section, where it is one of the few settings of the whole psalm rather than a single verse.', 'ai'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'Mikolot Mayim Rabim', 'Daphna Rosenberg', null, null, '42dce7b9-a2aa-5d74-8655-39c281557086', 'writers', null, 'exact', null, null, null, 'Daphna Rosenberg, a composer and main prayer leader of the Nava Tehila Jewish Renewal community in Jerusalem, set Psalm 93:4, the verse on God''s might above the roar of many waters. Nava Tehila sings her melodies in its chant-based Kabbalat Shabbat; Shireinu volume II prints this one after Psalm 93.', 'ai'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'Shalom Aleichem', 'Debbie Friedman', null, null, '059af035-92c9-43f7-b9aa-daabf97d8601', 'writers', 2010, 'circa', null, null, null, 'Debbie Friedman wrote the melody near the end of her life and played it for Rabbi Joy Levitt about two weeks before she died in January 2011, saying it would be her legacy. She never recorded it in a studio; after her death clergy across the Reform movement set out to teach it.', 'ai'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'Shalom Aleichem', 'Daphna Rosenberg', null, null, '059af035-92c9-43f7-b9aa-daabf97d8601', 'writers', null, 'exact', null, null, null, 'Daphna Rosenberg wrote the melody for Nava Tehila, the Jewish Renewal community in Jerusalem where she is a main prayer leader. Nava Tehila''s music library lists it as the community''s original Shalom Aleichem and shares chords and sheet music, and it opens the community''s Friday night gatherings.', 'ai'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'Shalom Aleichem', 'David Shneyer', null, null, '059af035-92c9-43f7-b9aa-daabf97d8601', 'writers', null, 'exact', null, null, null, 'David Shneyer, a Jewish Renewal rabbi and songwriter in the Washington, DC area, wrote the melody. His liturgical songs are sung in Renewal and Reform communities, and the Freedman Jewish Sound Archive lists several of his compositions; Shireinu volume II prints this Shalom Aleichem among its Kabbalat Shabbat settings.', 'ai'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'Shalom Aleichem', 'Traditional Chasidic', null, null, '059af035-92c9-43f7-b9aa-daabf97d8601', 'writers', null, 'exact', null, null, null, 'A traditional Chasidic melody for the Friday night greeting to the Shabbat angels, sung at home before Kiddush. Several Chasidic courts keep their own tunes for the text, including the Chabad melody attributed to Rabbi Schneur Zalman of Liadi; Shireinu volume II prints this one without naming a court.', 'ai'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'Shalom Aleichem', 'Sol Zim', null, null, '059af035-92c9-43f7-b9aa-daabf97d8601', 'writers', null, 'exact', null, null, null, 'Cantor Sol Zim, an American cantor and composer who released his music on his own Zimray Records label from the 1970s on, wrote the melody. His Shabbat and holiday albums brought his tunes into many synagogues; Shireinu volume II prints this Shalom Aleichem among its Kabbalat Shabbat settings.', 'ai'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'L''eila', 'Eliana Light', null, null, null, 'writers', null, 'exact', null, null, null, 'Eliana Light, an American songwriter and educator whose albums include Orah Hi, wrote the setting around the word l''eila, “beyond,” from the Chatzi Kaddish, which says God is beyond all blessing and song. Shireinu volume II places it at the start of the Shabbat evening Ma''ariv, where the Chatzi Kaddish is said.', 'ai'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'Lamdeini / Barchu', 'Yonatan Niv', null, null, '1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'writers', null, 'exact', null, null, null, 'Yonatan Niv''s medley joins Leah Goldberg''s prayer-poem asking God to teach the speaker to bless and pray with the call to worship, Barchu, that opens Ma''ariv. Shireinu volume II prints it at the start of the Shabbat evening service, using the poem as a doorway into the Barchu.', 'ai'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'Lamdeini', 'Benjie Ellen Schiller', null, null, '1ca7a5bf-7b26-5c4b-9893-b452cc581a72', 'writers', null, 'exact', null, null, null, 'Cantor Benjie Ellen Schiller, professor of cantorial arts at Hebrew Union College, set Leah Goldberg''s poem “Lamdeini, Elohai,” a prayer to be taught how to bless and pray, written by the Israel Prize-winning poet. Reform congregations sing it as a kavanah before the Shabbat evening service; Shireinu volume II places it there.', 'ai'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'Barchu', 'Noah Aronson', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Noah Aronson, a Boston-based songwriter and former member of the Maccabeats, wrote the melody for the call to worship that opens the evening service. His albums include Am I Awake (2011), Left Side of the Page and More Love, and his settings are sung in Reform congregations and at camps.', 'ai'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'Barchu', 'Rob Aronson', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Rob Aronson, a St. Louis song leader and songwriter who also works as a financial planner, wrote the melody for the call to worship that opens Ma''ariv. His 2018 debut album, Let Us Sing, explores the major Shabbat prayers, and Shireinu volume II prints this Barchu.', 'ai'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'Barchu', 'Debbie Jacobson, Joel Libava', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Debbie Jacobson and Joel Libava wrote the melody for Barchu, the call to worship that opens the evening service after Kabbalat Shabbat. Shireinu volume I prints it in the Sh''ma and its blessings section, among the settings of the call to prayer used in Reform congregations and camps.', 'ai'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'Barchu', 'Rachelle Nelson', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Cantor Rachelle Nelson, the first woman to serve as a Reform cantor in South Florida and now senior cantor emerita of Temple Beth Am in Miami, wrote the melody for the call to worship. Her compositions were celebrated in a 2023 concert; Shireinu volume I prints this Barchu.', 'ai'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'Barchu', 'Ari Posner', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Ari Posner''s melody sets Barchu, the call to worship and its congregational response that open the evening service proper after Kabbalat Shabbat. Shireinu volume II prints it in the Sh''ma and its blessings section, among eight settings of the call to prayer by songwriters from across the Reform world.', 'ai'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'Barchu', 'Ben Siegel', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Ben Siegel''s melody sets Barchu, the leader''s call to worship and the congregation''s reply that open the evening service. Shireinu volume I prints it in the Sh''ma and its blessings section, where it is one of the shorter settings, among several Barchu melodies from the Reform songleading world.', 'ai'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'Barchu / Ma''ariv Aravim', 'Yoel Sykes', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Yoel Sykes, a composer and prayer leader of the Nava Tehila community in Jerusalem, wrote the medley joining the call to worship with Ma''ariv Aravim, the blessing for God who brings on the evening. Many of Nava Tehila''s melodies are his, and the community''s music library shares them with leaders worldwide.', 'ai'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'Barchu', 'Craig Taubman', null, null, '99559b96-da2e-54a6-b35b-0c4a373a27e1', 'writers', null, 'exact', null, null, null, 'Craig Taubman, the Los Angeles songwriter who from 1997 created the Friday Night Live service at Sinai Temple with Rabbi David Wolpe, wrote the melody for the call to worship. His contemporary Shabbat settings spread from that service to congregations across North America; Shireinu volume II prints this one.', 'ai'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'Come', 'Chava Mirel', null, null, null, 'writers', null, 'exact', null, null, null, 'Chava Mirel wrote the music to English words the poet Stacey Zisook Robinson sent her after they met at a 2016 conference. Built on the Barchu, the call to worship, it became Mirel''s most widely sung song and she performed it at the 2019 URJ Biennial. Robinson died in 2021.', 'ai'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'Ma''ariv Aravim', 'Natalie Young', null, null, 'd5a5aa60-d4b8-5ed2-beb8-307c647d55e1', 'writers', null, 'exact', null, null, null, 'Cantor Natalie Young, an American cantor and composer who served Temple Beth El in Aliso Viejo, California, before moving to Beth Emet in Skokie, Illinois, in 2023, set the first blessing before the evening Shema. She writes for the Shabbat Anthology series and received the American Conference of Cantors'' Ba''al Chazon award in 2026.', 'ai'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'Roll Into Dark', 'Noam Katz', null, null, null, 'writers', null, 'exact', null, null, null, 'Noam Katz, a URJ camp songleader whose debut album Rakia (2001) mixed Hebrew and English Shabbat melodies, wrote this English song for the evening service. Shireinu places it among the blessings before the Shema; its title echoes the evening prayer''s image of God rolling light away before darkness. Katz''s later work draws on his time with the Abayudaya of Uganda.', 'ai'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'Ahavah Rabbah / Ahavat Olam', 'Marsha Attie', null, null, 'cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'writers', null, 'exact', null, null, null, 'Cantor Marsha Attie, a composer and recording artist ordained by the Academy for Jewish Religion California in 2014, paired the morning and evening blessings of God''s love that come before the Shema. Shireinu''s liturgy index files it under Ahavat Olam, the Friday night text; other singers perform and record her liturgical songs, among them “Sha''alu Shalom.”', 'ai'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'Ahavat Olam', 'Noah Diamondstein', null, null, 'cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'writers', null, 'exact', null, null, null, 'Rabbi Noah Diamondstein, a Reform rabbi and songwriter ordained by Hebrew Union College in 2020, set the evening blessing of God''s eternal love. His albums include Ashira L''Adonai (2018) and the four-part My Whole Heart, which features many Jewish artists, and he has served Temple Sinai in Washington and Temple Beth-El in Hillsborough, New Jersey.', 'ai'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'Ahavat Olam', 'Debbie Friedman', null, null, 'cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'writers', null, 'exact', null, null, null, 'Debbie Friedman set the evening blessing of God''s eternal love, the prayer said just before the Shema at Ma''ariv. Hal Leonard publishes it as sheet music, and an “Ahavat Olam” arranged by Friedman appears on Ani Ma-amin, an album she made with Ann Coppel and Ron Gilbert; Shireinu volume I prints it with her credit.', 'ai'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'Ahavat Olam', 'Eric Mandell', null, null, 'cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'writers', null, 'exact', null, null, null, 'Cantor Eric Mandell (1902–1988), born Erich Mendel in Gronau, Germany, served in Philadelphia and built one of the largest collections of Jewish music, which he gave to Gratz College in 1970; it now sits at the University of Pennsylvania. His setting of the evening blessing before the Shema comes from that mid-century cantorial world.', 'ai'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'Ahavat Olam', 'Gabriel Mann, Piper Rose Mann', null, null, 'cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'writers', null, 'exact', null, null, null, 'Gabriel Mann and Piper Rose Mann wrote this setting of the evening blessing of God''s eternal love, which comes just before the Shema. Shireinu volume II prints it in the Sh''ma u''virchoteiha section of the Shabbat evening service, alongside newer camp and synagogue settings of the same prayer.', 'ai'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'Ahavat Olam', 'Craig Taubman', null, null, 'cad95cc3-de98-54ba-8dd8-9fb24f2b030b', 'writers', null, 'exact', null, null, null, 'Craig Taubman, the Los Angeles songwriter behind Friday Night Live, a monthly service begun with Rabbi David Wolpe at Sinai Temple in 1998, set the evening blessing of God''s eternal love. His settings for that service, recorded on Friday Night Live (1999), spread to Reform and Conservative congregations across North America.', 'ai'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'Ashreinu / Shema', 'William Sharlin, Max Helfman', null, null, '24b64acd-3b27-597c-a66c-d2775c670d00', 'writers', null, 'exact', null, null, null, 'A pairing of Ashreinu (“Happy are we”) with the Shema, credited to William Sharlin (1920–2012), cantor of Leo Baeck Temple in Los Angeles from 1954, and Max Helfman, who taught him. Sharlin trained two generations of Reform cantors; an “Ashreinu – Shema” appears in his recorded Service on the Receiving and Transmission of the Torah.', 'ai'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'Bedtime Shema', 'Jordan Franzel, Lisa Silverstein Tzur', null, null, null, 'writers', null, 'exact', null, null, null, 'An English song built on the bedtime Sh''ma, the prayer said before sleep, written by Cantor Jordan Franzel with Lisa Silverstein Tzur. Franzel recorded it as “The Bedtime Sh''ma” on his 2015 album Experiments Out of Nusach, Vol. 2, and Shireinu prints it in its Sh''ma section.', 'ai'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'Shema', 'Tzvika Pik', 'Sh''ma Yisrael Adonai Eloheinu Adonai echad', null, '24b64acd-3b27-597c-a66c-d2775c670d00', 'writers', 1972, 'exact', null, null, null, 'Israeli pop star Tzvika Pik wrote this melody for the 1972 Chasidic Song Festival, where it took third prize, and recorded it on his album that year. Yeshivot first objected to a Shema heard in discotheques, yet within a few years it was sung in synagogues and summer camps worldwide; Gates of Song (1987) prints it.', 'ai'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Shema', 'Sam Powers, Zach Powers', null, null, '24b64acd-3b27-597c-a66c-d2775c670d00', 'writers', null, 'exact', null, null, null, 'Sam Powers, Zach Powers and Meryl Rudy wrote this setting of the Shema, the declaration of God''s oneness from Deuteronomy 6:4 at the heart of every service. Shireinu volume II prints it in the Shabbat evening service among newer camp and synagogue settings of the verse.', 'ai'),
    ('72557160-c862-5762-9353-7c1016464130', 'Shema', 'Beth Schafer', null, null, '24b64acd-3b27-597c-a66c-d2775c670d00', 'writers', null, 'exact', null, null, null, 'Beth Schafer, an Atlanta songwriter and cantorial soloist at Temple Beth Tikvah, set the Shema, the verse from Deuteronomy 6:4 at the heart of every service. She has said each generation finds its own Shema melody; her Sh''ma is published as sheet music, and her albums include Build That Bridge (2007) and Raise It Up Bring It Down (2009).', 'ai'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'Shema', 'Salomon Sulzer', 'Sh''ma Yisrael Adonai Eloheinu Adonai echad', null, '24b64acd-3b27-597c-a66c-d2775c670d00', 'writers', null, 'exact', null, null, null, 'The Shema melody most Reform and Conservative congregations sing in unison is attributed to Salomon Sulzer (1804–1890), cantor in Vienna. ReformJudaism.org notes musicologists think it grew out of his choral setting and changed over generations, like a game of telephone, into the familiar congregational tune.', 'ai'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'Shema / V''ahavta', 'Debbie Friedman', null, null, '24b64acd-3b27-597c-a66c-d2775c670d00', 'writers', 1972, 'circa', null, null, null, 'Debbie Friedman''s V''ahavta was her first song, written for a teen creative service, and she recorded it with her Shema on her debut album Sing Unto God (1972), sung with a high school choir. The two tracks were joined on the 1994 CD reissue, and the pairing became standard in Reform camps and congregations.', 'ai'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'V''ahavta', 'Michael Isaacson', null, null, '34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'writers', null, 'exact', null, null, null, 'Michael Isaacson''s setting of the V''ahavta, the paragraph that follows the Sh''ma. Isaacson, one of the songwriters who shaped the Reform youth and camp repertoire, saw it sung in NFTY, and it appears as “V''ahavta (Isaacson)” on The Complete NFTY Recordings 1972–1989.', 'ai'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'V''ahavta', 'Julie Silver', null, null, '34d7d86d-3020-58bd-bfc7-81953fb45fa9', 'writers', null, 'exact', null, null, null, 'Julie Silver''s setting of the V''ahavta, the commandment to love God that follows the Sh''ma. She recorded it on Walk With Me (1994), her third album, and the song later went into The Julie Silver Songbook, which draws on her first three recordings and is used by Reform song leaders.', 'ai'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'Emet', 'Traditional', null, null, '7be2e863-c875-521d-879c-02ae7b3110c3', 'writers', null, 'exact', null, null, null, 'A traditional melody for Emet Ve''emunah, the blessing after the evening Sh''ma that affirms God''s faithfulness and leads into Mi Chamocha. Shireinu prints it without a composer, as one of the nusach-based tunes many Reform congregations keep for this short passage between the Sh''ma and the song at the sea.', 'ai'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'Mi Chamocha', 'Elana Arian', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Elana Arian''s setting of Mi Chamocha, the song of the Israelites at the sea. She recorded it on A Spark of Light (2019), an album of her prayer settings for the Shabbat evening service that also carries her Hashkiveinu and Adonai S''fatai, and the setting appears in Shireinu Volume II.', 'ai'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'Mi Chamocha', 'Ilan Diamond', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'A Mi Chamocha by Ilan Diamond, published in Shireinu Volume II (2025). Transcontinental''s audio supplement for the volume records it with Samantha Sheran singing, so song leaders can learn the melody from the book''s companion recording.', 'ai'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'Mi Chamocha', 'Isadore Freed', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Isadore Freed''s Mi Chamocha, written for the Reform synagogue by the composer and organist who wrote much of the mid-century American Reform service music. The American Conference of Cantors chose it for Nashir B''yachad (1993), the Reform movement''s first recording of its basic Shabbat melodies.', 'ai'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'Mi Chamocha', 'Debbie Friedman', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'One of Debbie Friedman''s settings of Mi Chamocha. She set the text more than once and recorded it on Sing Unto God (1972), Ani Ma''amin (1974), And the Youth Shall See Visions (1981) and And You Shall Be a Blessing (1989), and her anthology prints four Mi Chamocha lead sheets.', 'ai'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'Mi Chamocha / Adonai Yimloch', 'Debbie Friedman', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'One of Debbie Friedman''s settings of Mi Chamocha. She set the text more than once and recorded it on Sing Unto God (1972), Ani Ma''amin (1974), And the Youth Shall See Visions (1981) and And You Shall Be a Blessing (1989), and her anthology prints four Mi Chamocha lead sheets.', 'ai'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'Mi Chamocha', 'Lisa Glatzer Shenson', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Lisa Glatzer Shenson''s Mi Chamocha, one of the settings that spread through NFTY, the Reform youth movement. It was recorded by NFTY song leaders and reissued as “Mi Chamocha (Glatzer Shenson)” on The Complete NFTY Recordings 1972–1989, which keeps the youth movement''s best-known songs from those years.', 'ai'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'Mi Chamocha', 'Jeff Klepper', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Jeff Klepper''s Mi Chamocha. Klepper, a cantor and half of Kol B''Seder with Dan Freelander, recorded it as a bonus track on his album Yom Chadash: A New Day, made with keyboardist and harmonica player Howard Levy, alongside his settings of V''shamru and Haporeis Sukat Shalom.', 'ai'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'Mi Chamocha', 'Charlie Kramer', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Charlie Kramer''s Mi Chamocha, recorded on his 2021 album Blind, which also carries his Adonai S''fatai. Shireinu Volume II prints both, part of the volume''s newer generation of Reform song leader settings, and the book''s 2025 playlist uses Kramer''s own recording of the Adonai S''fatai.', 'ai'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'Mi Chamocha', 'Lisa Levine', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Cantor Lisa Levine''s Mi Chamocha. Levine, ordained in 1989, has published a dozen songbooks and ten albums of worship music, and recorded a Mi Chamocha with her congregation''s youth and teen choirs on Soulful Shabbat Ruach (2011).', 'ai'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'Mi Chamocha', 'Mark Lipson', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Mark Lipson''s Mi Chamocha, recorded on Mark Lipson''s Classic Rock Shabbat with his band The Lost Tribe, Cantor Shirah Sklar and the Temple Shalom Youth Choir. The album sets Shabbat evening prayers in a classic rock style, and the setting is in Shireinu Volume II.', 'ai'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'Mi Chamocha', 'Sheldon Low, Hadar Orshalimy', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'A Mi Chamocha by Sheldon Low and Hadar Orshalimy, printed in Shireinu Volume II. Low, a Reform songwriter and song leader, has recorded Mi Chamocha on two of his albums, On 1 Foot (2008) and Light Up Shabbat (2009).', 'ai'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'Mi Chamocha', 'Allan Naplan', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Allan Naplan''s Mi Chamocha, released as a single in 2025, the same year Shireinu Volume II printed it. Naplan recorded it under his own name, and the single is the setting''s only recording found so far, so the book and the single are where most song leaders will meet it.', 'ai'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'Mi Chamocha', 'Josh Nelson', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Josh Nelson''s Mi Chamocha, first released on Ruach 5771: New Jewish Tunes (2011), Transcontinental''s annual collection of new songs for Reform worship. Milton Vann later recorded it live with Nelson on Declaration (2016), and it is among the most recorded of the newer Mi Chamochas.', 'ai'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'Mi Chamocha', 'Dan Nichols, Mason Cooper', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'A Mi Chamocha credited in Shireinu to Dan Nichols and Mason Cooper. Nichols, leader of the band E18hteen and a fixture of Reform camps, has recorded Mi Chamocha on Kol Hashabbat (2002) and Beautiful and Broken (2016).', 'ai'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'Mi Chamocha', 'Michael Hunter Ochs', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Michael Hunter Ochs''s Mi Chamocha. Cantor Shira Ginsburg recorded it with Ochs as “Freedom (Mi Chamocha)” on Cantor Shira Ginsburg Sings the Songs of Michael Hunter Ochs (2020), an album given over to his synagogue songs.', 'ai'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'Mi Chamocha', 'Rick Recht', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Rick Recht''s Mi Chamocha, from his Shabbat Alive! service album (2001). Recht, who founded Jewish Rock Radio, re-recorded it as “Mi Chamocha / Hashkivenu” on Shabbat Alive! Live, taped at United Hebrew Congregation in St. Louis in 2005, and still uses it in his concert services.', 'ai'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'Mi Chamocha', 'Hanna Tiferet Siegel', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Rabbi Hanna Tiferet Siegel''s Mi Chamocha, from the Jewish Renewal world. It was recorded as “Mi Khamokha” by the ensemble Shir Hadash on Or Shalom, alongside her Psalm 117 setting, and Shireinu Volume II prints it with her Adonai S''fatai.', 'ai'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'Mi Chamocha', 'Richard Silverman', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Cantor Richard Silverman''s Mi Chamocha. He recorded it on Shabbat Anthology Volume I (2003), Transcontinental''s collection of Shabbat settings from Reform cantors and songwriters, where it sits beside Danny Maseng''s V''sham''ru and Safam''s Yism''chu. Shireinu Volume II prints the setting.', 'ai'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'Mi Chamocha', 'Daniel Singer', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'Daniel Singer''s Mi Chamocha. Cantor Azi Schwartz sang it at Park Avenue Synagogue in New York, which shared a video of “Mi Khamokha (setting by Daniel Singer)”, and Shireinu Volume II prints it for congregations and song leaders.', 'ai'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'Mi Chamocha', 'Traditional Indian', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'A traditional Indian melody fitted to the words of Mi Chamocha, adapted by Zach Fredman and Shir Meira Feit. Shireinu Volume II prints it among a handful of settings drawn from beyond the Ashkenazi and American repertoire, beside a Zulu melody for the same prayer.', 'ai'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'Mi Chamocha', 'Traditional Zulu', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', null, 'exact', null, null, null, 'A traditional Zulu melody carrying the words of Mi Chamocha, adapted by Cantor Michael Smolash and arranged by Saul Kaye. Smolash, a cantor who has written several prayer settings for Ruach, and Kaye, a guitarist who records Jewish blues, shaped it for congregational singing, and Shireinu Volume II prints it.', 'ai'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'Mi Chamocha', 'Sol Zim', null, null, '4127b741-da04-5042-bf89-178dad62a62c', 'writers', 1974, 'circa', null, null, null, 'Cantor Sol Zim''s Mi Chamocha, recorded as “Mi Chomocho” on David Superstar (1974), his Friday night rock service, one of the early attempts to bring rock into the synagogue. Zim spent decades recording and touring Jewish music for families, and Shireinu Volume II prints the setting.', 'ai'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'Standing at the Sea', 'Ellen Allard', null, null, null, 'writers', null, 'exact', null, null, null, 'An English song on the crossing of the Red Sea, written by Ellen Allard and sung in place of or beside Mi Chamocha. She recorded it with her husband Peter Allard on Bring the Sabbath Home (2003), a family Shabbat album from the duo known for Jewish children''s music.', 'ai'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Let There Be Love', 'Noah Aronson, Jodi Sufrin', null, 'Let there be love', '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'A duet for the Hashkiveinu prayer: Noah Aronson and Cantor Jodi Sufrin''s English song “Let There Be Love”, written at Temple Beth Elohim in Wellesley, Massachusetts, in 2013, is sung against Cantor Daniel Singer''s Hebrew Hashkiveinu. The English words are Chaim Stern''s version of the prayer. Aronson released it on The Left Side of the Page (2013), and Shireinu Volume II prints it under “Hashkiveinu”.', 'ai'),
    ('7b790363-a590-5392-8321-459449c202e3', 'Hashkiveinu', 'Steve Brodsky, Yoshi Zweiback', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Rabbi Yoshi Zweiback wrote the melody as a song leader at Gindling Hilltop Camp, when Rabbi Steven Leder asked him for a Hashkiveinu. Tried first at camp, it became, in his words, by far the most widely sung thing he has written, and it is now heard at Reform camps across the country.', 'ai'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'Hashkiveinu', 'Michelle Citrin', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Michelle Citrin''s Hashkiveinu. Citrin, a Brooklyn singer-songwriter known for viral holiday songs such as “20 Things To Do with Matzah” and for her Ruach entries, also writes for worship; Shireinu Volume II prints this setting of the evening prayer for protection.', 'ai'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'Hashkiveinu', 'Steve Dropkin', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Steve Dropkin''s Hashkiveinu, recorded by Dropkin on Shabbat Anthology Volume II (2004), Transcontinental''s collection of Shabbat evening settings for Reform congregations. Dropkin, a songwriter and song leader whose Al Sh''loshah D''varim is also in Shireinu, sets the prayer for protection through the night.', 'ai'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'Hashkiveinu', 'Debbie Friedman', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Debbie Friedman''s Hashkiveinu, from her album The Water in the Well (2001), one of her later settings of the evening prayer for shelter. Shireinu Volume II prints it, and its audio supplement includes a new recording by Eden Franco.', 'ai'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'Hashkiveinu', 'Alan Goodis', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Alan Goodis''s Hashkiveinu, released on Ruach 5781: New Jewish Tunes (2021), Transcontinental''s yearly collection of new songs for Reform worship. Goodis, a songwriter and song leader, has several settings in Shireinu Volume II, among them Al Sh''losha D''varim and Halelli.', 'ai'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'Hashkiveinu', 'Lisa Levine', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Cantor Lisa Levine''s Hashkiveinu. Her melody for the evening prayer opens with an English paraphrase and was arranged for choir by David Appelman as “Shelter of Your Peace” (2008), published by Transcontinental; Shireinu Volume II prints her setting for congregational singing.', 'ai'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'Hashkiveinu', 'Dan Nichols', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Dan Nichols''s Hashkiveinu, which he recorded with his band E18hteen on My Heart Is in the East (2004) and again on 18 on 18 (2010), a retrospective of the band''s songs. Nichols writes for Reform camps and youth services, where his settings are widely sung.', 'ai'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'Hashkiveinu', 'Ian Simpson, Jeremy Sipe', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Ian Simpson and Jeremy Sipe wrote this Hashkiveinu for Double Chai, their bicoastal duo. It appears on their self-titled debut album (2023), produced by Central Synagogue of New York, and they also released it as a single with Elana Arian.', 'ai'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'Hashkiveinu', 'Craig Taubman', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Craig Taubman''s Hashkiveinu, from Friday Night Live (1999), the service he wrote after Rabbi David Wolpe of Sinai Temple in Los Angeles asked him in 1997 for new Friday night music. Taubman has re-recorded it on The Shabbat Lounge (2006) and 36 Years in Song.', 'ai'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'Ufros Aleinu', 'Traditional', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'A traditional melody for Ufros Aleinu, the line of Hashkiveinu that asks God to spread a shelter of peace over us. Shireinu prints it without a composer, as a short tune congregations often sing on its own within the prayer.', 'ai'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'Haporeis Sukat Shalom', 'Stacy Beyer', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Stacy Beyer''s setting of Haporeis Sukat Shalom, the blessing that closes Hashkiveinu on Shabbat. She recorded it on her album Ha Makom (The Place) (2004), and twenty years later sings it herself on the Shireinu Volume II audio supplement.', 'ai'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'Haporeis Sukat Shalom', 'Jeff Klepper', null, null, '732a4ce4-7d9c-536f-ace0-17832af886f4', 'writers', null, 'exact', null, null, null, 'Jeff Klepper''s Haporeis Sukat Shalom, the closing blessing of the Shabbat Hashkiveinu. Klepper recorded it on Yom Chadash: A New Day, and Kol B''Seder, his duo with Dan Freelander, included it on Snapshots: The Best of Kol B''Seder, Vol. 1 (2004).', 'ai'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'V''shamru', 'Andrew Bernard', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'Andrew Bernard''s V''shamru, the verses from Exodus on keeping Shabbat as a sign of the covenant. Shireinu Volume II prints it, and its audio supplement records it with Cantor Don Croll singing and Bernard taking part.', 'ai'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'V''shamru', 'Debbie Friedman', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'One of Debbie Friedman''s two settings of V''shamru, the Exodus verses on keeping Shabbat. She recorded V''sham''ru on Ani Ma''amin (1974) and on And You Shall Be a Blessing (1989), and a four-part choral arrangement of her setting by Jonathan Comisar is published by Transcontinental.', 'ai'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'V''shamru', 'Jeff Klepper', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'Jeff Klepper''s V''shamru, recorded as a bonus track on his album Yom Chadash: A New Day with keyboardist Howard Levy. Klepper, cantor and co-founder of Kol B''Seder, wrote many of the Reform movement''s camp-born prayer settings; Shireinu Volume II prints this one.', 'ai'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'V''shamru', 'Danny Maseng', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'Danny Maseng''s V''shamru, the Exodus verses on keeping Shabbat. Maseng, a singer and songwriter, recorded it for Shabbat Anthology Volume I (2003), Transcontinental''s collection of Shabbat settings by Reform cantors and songwriters, and Shireinu Volume II prints it.', 'ai'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'V''shamru', 'Dan Nichols, Mason Cooper', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'A V''shamru credited in Shireinu to Dan Nichols and Mason Cooper. Nichols recorded V''shamru with his band E18hteen on Kol Hashabbat: Voice of the Sabbath (2002), their Shabbat service album, and again on 18 on 18 (2010).', 'ai'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'V''shamru', 'Moshe Rothblum', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'Cantor Moshe Rothblum''s V''shamru, which he recorded on Shaarei Shabbat: Songs and Blessings for Your Jewish Home (1992). The American Conference of Cantors chose it for Nashir B''yachad (1993), the Reform movement''s recording of the melodies it considers basic Shabbat repertoire.', 'ai'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'V''shamru', 'Craig Taubman', null, null, '3df22e46-08b8-55cc-a1b9-be8493d75d31', 'writers', null, 'exact', null, null, null, 'Craig Taubman''s V''shamru, recorded on The Shabbat Lounge (2006) and Holy Ground (2009). Taubman, whose Friday Night Live service began at Sinai Temple in Los Angeles, sets the Exodus verses on keeping Shabbat; Shireinu Volume II prints it.', 'ai'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'Yismechu B''malchutcha', 'Shlomo Katz', null, null, '4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'writers', null, 'exact', null, null, null, 'Rabbi Shlomo Katz''s Yismechu, his melody for the Shabbat prayer of rejoicing in God''s kingship. Katz, a singer and teacher in the Carlebach tradition, recorded it on Live in Melbourne (2011), and Yaakov Shwekey has sung it in a Shabbat medley.', 'ai'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'Yismechu B''malchutcha', 'Jeff Klepper', null, null, '4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'writers', null, 'exact', null, null, null, 'Jeff Klepper''s Yism''chu, the Shabbat prayer of joy in God''s kingship. It is recorded as a choral arrangement on Kol B''Seder for Choir, Transcontinental''s collection of the Klepper and Freelander repertoire, and Shireinu Volume I prints the setting for congregational singing.', 'ai'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'Yismechu B''malchutcha', 'Robbie Solomon', null, null, '4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'writers', null, 'exact', null, null, null, 'Robbie Solomon''s Yismechu, sung by Safam, the Jewish vocal band he belongs to. Safam recorded it on Bittersweet, and the group''s Yism''chu was chosen for Transcontinental''s Shabbat Anthology Volume I (2003); Shireinu Volume I prints it.', 'ai'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'Yismechu B''malchutcha', 'Traditional', null, null, '4e7e7e48-3d69-50a6-a31b-248de2dfd943', 'writers', null, 'exact', null, null, null, 'A traditional melody for Yism''chu, the Shabbat prayer of rejoicing. The American Conference of Cantors recorded it on Nashir B''yachad (1993), the Reform movement''s first recording of basic Shabbat melodies, beside Isadore Freed''s setting of the same text.', 'ai'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'Open My Lips', 'Ellen Allard', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'Ellen Allard''s Adonai S''fatai, the verse from Psalm 51 that opens the T''filah, which she titles “Open My Lips”. She recorded it with Peter Allard on Bring the Sabbath Home (2003), their family Shabbat album, and Shireinu Volume II prints it.', 'ai'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'Adonai S''fatai', 'Noah Aronson', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'Noah Aronson''s Adonai S''fatai, the short verse that opens the standing prayer. He recorded it on Am I Awake (2011). Aronson, long composer in residence at Temple Beth Elohim in Wellesley, Massachusetts, is one of the most widely sung Reform songwriters of his generation.', 'ai'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'Adonai S''fatai', 'Shani Ben-Or, Rina Epstein', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'An Adonai S''fatai by Shani Ben-Or and Rina Epstein, the verse from Psalm 51 sung before the T''filah. Shireinu Volume II (2025) prints it, and the volume''s audio supplement records it with Hannah Gundersheim singing.', 'ai'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'Adonai S''fatai', 'Lucy Greenbaum', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'Lucy Greenbaum''s Adonai S''fatai, first released on her EP Sing Your Strength (2017) and chosen for Ruach 5779: New Jewish Tunes (2019), Transcontinental''s yearly collection of new worship songs for Reform congregations. Shireinu Volume II prints it with her own recording on its playlist.', 'ai'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'Adonai S''fatai', 'Charlie Kramer', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'Charlie Kramer''s Adonai S''fatai, recorded on his 2021 album Blind alongside his Mi Chamocha. Shireinu Volume II prints both, among the newer settings it gathers for Shabbat evening worship, and its playlist for the book uses Kramer''s recording of this one.', 'ai'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'Adonai S''fatai', 'Hanna Tiferet Siegel', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'Rabbi Hanna Tiferet Siegel''s Adonai S''fatai, the plea to open one''s lips in praise that begins the T''filah. Siegel, a Jewish Renewal rabbi and songwriter whose Mi Chamocha is also in Shireinu Volume II, writes melodies meant for whole congregations to sing.', 'ai'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'Adonai S''fatai', 'Craig Taubman', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'Craig Taubman''s Adonai S''fatai, first recorded on Voice of the Spirit (1996) and then on Friday Night Live (1999), the service album from Sinai Temple in Los Angeles, where it was split into parts around the T''filah. It also appears on his collections How Good and 36 Years in Song.', 'ai'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'Adonai S''fatai', 'Traditional', null, null, '759ca679-389f-528c-bac3-0b81205a3cab', 'writers', null, 'exact', null, null, null, 'The traditional chant for Adonai S''fatai, the verse from Psalm 51 said before the T''filah. The American Conference of Cantors recorded it on Nashir B''yachad (1993), the Reform movement''s recording of basic Shabbat melodies, where it runs well under a minute.', 'ai'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'Avot V''imahot', 'Adolf Katchko', null, null, 'fc6b2eb4-c2f8-579d-ba01-36a80d588bcc', 'writers', null, 'exact', null, null, null, 'Cantor Adolf Katchko''s chant for Avot, the first blessing of the T''filah, which Reform congregations now sing as Avot V''imahot with the matriarchs added. It remains a standard Friday night melody, and the American Conference of Cantors recorded it on Nashir B''yachad (1993).', 'ai'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'Gevurot', 'Traditional', null, null, '5825117b-379d-511a-8b06-7149d873b124', 'writers', null, 'exact', null, null, null, 'A traditional melody for G''vurot, the second blessing of the T''filah, praising God''s power to sustain the living. Shireinu Volume I prints it without a composer, the setting many Reform congregations chant on Friday night after Avot V''imahot.', 'ai'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'Atah Kadosh', 'Beth Schafer', null, null, '5760b32d-9c67-5795-b7d0-14400dfaaee5', 'writers', null, 'exact', null, null, null, 'Beth Schafer''s Atah Kadosh, the blessing of God''s holiness in the T''filah. She released it as a single in 2025 and recorded it with Julie Silver on her album Sinai. Schafer, a singer-songwriter, has several prayer settings in Shireinu Volume II.', 'ai'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'Yah Ana Emtza''acha', 'Sam Blustin', null, null, 'f439ee0e-a13d-5e52-85e2-a572f4617f86', 'writers', null, 'exact', null, null, null, 'Sam Blustin''s melody for “Yah Ana Emtza''acha,” Yehuda Halevi''s medieval poem of searching for God, which asks where the One who fills the world can be found. Shireinu Volume II prints it in the T''filah section of the Shabbat evening service, where Reform congregations use it as a meditation before the Amidah.', 'ai'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'Yah Ana Emtza''acha', 'Ellen Dreskin, Dan Nichols', null, null, 'f439ee0e-a13d-5e52-85e2-a572f4617f86', 'writers', 2015, 'circa', null, null, null, 'Ellen Dreskin and Dan Nichols set Yehuda Halevi''s poem of seeking God for prayer use. Nichols recorded it as “Yah Ana,” the closing track of Beautiful and Broken (2015), an acoustic album of prayer and psalm settings he released one song a week from his website, with Elana Arian on violin and vocals.', 'ai'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'Retzeih', 'Julie Silver', null, null, 'e9b526d8-7590-5470-9a4a-96e64b89940b', 'writers', null, 'exact', null, null, null, 'Julie Silver''s setting of “Retzeih,” the Avodah blessing of the Amidah that asks God to accept Israel''s prayer with favor. Silver, a Reform singer-songwriter whose albums since the early 1990s are staples of the camp and synagogue world, is credited with it in Shireinu Volume II.', 'ai'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'Modim Anachnu Lach', 'Rene Cohen, Robert Weiner', null, null, '6febd616-73d4-51e1-88fe-b41c07ea3210', 'writers', null, 'exact', null, null, null, 'Rene Cohen and Robert Weiner''s melody for “Modim Anachnu Lach,” the thanksgiving blessing of the Amidah, printed in the first Shireinu volume (The Complete Jewish Songbook). It sits in the Hoda''ah section of the Shabbat evening service, where the congregation sings the opening words of thanks together.', 'ai'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'Modim Anachnu Lach', 'Debbie Friedman', null, null, '6febd616-73d4-51e1-88fe-b41c07ea3210', 'writers', null, 'exact', null, null, null, 'Debbie Friedman''s melody for “Modim Anachnu Lach,” the Amidah''s blessing of thanks, printed in the first Shireinu volume. Friedman''s settings, first spread through NFTY and Reform summer camps from the early 1970s, shaped the sound of North American Reform worship, and her prayer songs remain in wide congregational use.', 'ai'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'Modim Anachnu Lach', 'Jeff Klepper', null, null, '6febd616-73d4-51e1-88fe-b41c07ea3210', 'writers', 1997, 'circa', null, null, null, 'Jeff Klepper''s melody for the Amidah''s thanksgiving blessing. He recorded it as “Modim” on In This Place (1997), recorded in 1996, and it appears in his Shabbat evening anthology and in the Kol B''Seder for Choir arrangements. Klepper, co-founder of Kol B''Seder, wrote many settings sung in Reform congregations.', 'ai'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'Modim Anachnu Lach', 'Sally Neff', null, null, '6febd616-73d4-51e1-88fe-b41c07ea3210', 'writers', null, 'exact', null, null, null, 'Cantor Sally Neff''s melody for “Modim Anachnu Lach,” the thanksgiving blessing of the Amidah. Transcontinental Music recorded it as “Modim” for Shabbat Anthology Volume IX, which pairs an artist version with a congregational one, and printed it in Shireinu Volume II.', 'ai'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'Modim Anachnu Lach', 'Julie Silver, Rosalie Will', null, null, '6febd616-73d4-51e1-88fe-b41c07ea3210', 'writers', null, 'exact', null, null, null, 'Julie Silver and Cantor Rosalie Will''s setting of the Amidah''s blessing of thanks, printed in Shireinu Volume II and recorded for its audio supplement. Congregations and Jewish educators pass it around as a favorite gratitude song, and synagogues have posted their own performances of it.', 'ai'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'Selah', 'David Goldstein, Alan Goodis', null, null, null, 'writers', null, 'exact', null, null, null, 'An English song by David Goldstein and Alan Goodis that Shireinu Volume II places in the Hoda''ah (thanksgiving) section of the Shabbat evening service. Transcontinental Music recorded Goodis singing it, credited “Goldstein/Goodis,” for Shabbat Anthology Volume X.', 'ai'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'Shalom Rav', 'Elana Arian', null, null, 'db591fb4-107f-4805-a782-db4782346dad', 'writers', null, 'exact', null, null, null, 'Elana Arian''s setting of “Shalom Rav,” the evening Amidah''s closing prayer for abundant peace. Arian, a New York songwriter and violinist on the faculty of Hebrew Union College, recorded it on If We Loved Like That (2025), and Transcontinental publishes it in sheet music and in Shireinu Volume II.', 'ai'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'Shalom Rav', 'Craig Taubman', null, null, 'db591fb4-107f-4805-a782-db4782346dad', 'writers', 1999, 'circa', null, null, null, 'Craig Taubman''s setting of the evening prayer for peace, from Friday Night Live (1999), the album of music he wrote for a monthly Kabbalat Shabbat service at Sinai Temple in Los Angeles at Rabbi David Wolpe''s invitation. The service drew large crowds and its music was taken up by other congregations.', 'ai'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'Lo Yisa Goy', 'Shalom Altman', null, null, 'd742ff6f-7154-5126-af2a-d951049679ce', 'writers', 1948, 'exact', null, null, null, 'Shalom Altman (1911–1986), a Juilliard-trained composer and educator who headed music at Gratz College, wrote this melody in 1948 as a two-part round on Isaiah 2:4, “nation shall not lift up sword against nation.” It is published as a lead sheet and sung in schools and synagogues.', 'ai'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'Lo Yisa Goy', 'Traditional', null, null, 'd742ff6f-7154-5126-af2a-d951049679ce', 'writers', null, 'exact', null, null, null, 'A traditional melody for Isaiah 2:4, the prophet''s vision that nations will beat swords into plowshares and learn war no more. Shireinu Volume I prints it beside Shalom Altman''s round in the Shalom section of the Shabbat evening service, where it is sung as a prayer for peace.', 'ai'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'Anymore', 'Jacob Spike Kraus', null, null, null, 'writers', null, 'exact', null, null, null, 'Jacob Spike Kraus''s English song built on Isaiah 2:4, recorded as “Anymore (Lo Yisa Goi)” on his From Strength to Strength EP and album. Shireinu Volume II places it in the Shalom section of the Shabbat evening service, beside the Hebrew settings of the same verse.', 'ai'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Elohai N''tzor', 'Danny Maseng', null, null, 'e6d0b293-0b2f-5fed-897a-aaa893384dd2', 'writers', null, 'exact', null, null, null, 'Danny Maseng''s setting of “Elohai N''tzor,” the personal prayer that closes the Amidah, asking God to guard the tongue from evil. Maseng, born in Tel Aviv in 1950 and later cantor at Temple Israel of Hollywood, recorded it for Shabbat Anthology Volume I; Pink Martini covered it on Joy to the World (2010).', 'ai'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'Yihyu L''ratzon', 'Elana Arian', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'Elana Arian''s setting of Psalm 19:15, “may the words of my mouth and the meditations of my heart be acceptable,” which closes the Amidah''s silent prayer. She recorded it on A Spark of Light, Transcontinental included it on Shabbat Anthology Volume IX, and she discussed writing it on the Jewish Songwriter podcast in 2019.', 'ai'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'Yihyu L''ratzon', 'Michelle Citrin', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'Michelle Citrin''s setting of Psalm 19:15, the verse that closes the silent Amidah. Citrin, a singer-songwriter known for viral Jewish holiday videos such as “Rosh Hashanah Girl,” recorded it for the URJ''s Ruach 5775: New Jewish Tunes collection, and Shireinu Volume II includes it.', 'ai'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'Yihyu L''ratzon', 'Noah Diamondstein', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'Rabbi Noah Diamondstein''s setting of Psalm 19:15, the closing verse of the Amidah''s silent prayer, printed in Shireinu Volume II. Diamondstein, a Reform rabbi and songwriter, released Ashira L''Adonai in 2019, produced by Dan Nichols, and the four-part My Whole Heart in 2022.', 'ai'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'Yihyu L''ratzon', 'Josh Nelson', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'Josh Nelson''s setting of Psalm 19:15, which closes the silent Amidah. He recorded it with the Josh Nelson Project on the album Lift, and Transcontinental issued it on Shabbat Anthology Volume VI. Nelson, a Reform songwriter and worship leader, is a regular at URJ camps and Biennials.', 'ai'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'Yihyu L''ratzon / Oseh Shalom', 'Marshall Portnoy', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'Marshall Portnoy''s medley joins Psalm 19:15 to “Oseh Shalom,” the two passages that close the Amidah, into one meditation. Transcontinental recorded it as “Meditation (Yih''yu L''ratzon – Oseh Shalom),” sung by Faryn Kates Rudnick, on the Marshall Portnoy Anthology.', 'ai'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'Yihyu L''ratzon', 'Ian Silver, Julie Schorsch', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'Ian Silver and Julie Schorsch''s setting of Psalm 19:15, the verse that ends the silent prayer of the Amidah, printed in the first Shireinu volume. It belongs to the T''filat halev section, where congregations move from private prayer back to singing together.', 'ai'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'Yihyu L''ratzon', 'Traditional', null, null, '2b721364-eeb8-51e9-95a5-6a9d422e0f02', 'writers', null, 'exact', null, null, null, 'A traditional melody for Psalm 19:15, “may the words of my mouth and the meditations of my heart be acceptable,” sung at the close of the Amidah. Shireinu Volume I prints it among the settings for the end of the silent prayer in the Shabbat evening service.', 'ai'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'May the Words', 'Debbie Friedman', null, null, null, 'writers', null, 'exact', null, null, null, 'Debbie Friedman''s English setting of Psalm 19:15, sung at the close of the Amidah''s silent prayer. The Milken Archive of Jewish Music recorded it with the 72 Camerata of Highland Park Senior High School under Mark Leonard for its Sabbath Eve collection, and it is a standard in Reform congregations.', 'ai'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'May the Words', 'Benjie Ellen Schiller', null, null, null, 'writers', null, 'exact', null, null, null, 'Cantor Benjie Ellen Schiller''s English setting of Psalm 19:15 for the close of the silent Amidah. Schiller, a composer and longtime faculty member of Hebrew Union College''s cantorial school, recorded it as “May the Words (Schiller)” on Transcontinental''s Shabbat Anthology Volume II.', 'ai'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'Oseh Shalom', 'Elana Arian', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Elana Arian''s setting of “Oseh Shalom,” the prayer for peace that closes the Amidah and the Kaddish. She recorded it on A Spark of Light, and Congregation Beit Simchat Torah in New York has featured it in services with music director Joyce Rosenzweig.', 'ai'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'Oseh Shalom', 'Steve Dropkin', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Steve Dropkin''s setting of “Oseh Shalom,” the closing line of the Amidah and the Kaddish. It was included on the URJ''s Ruach 5761: New Jewish Tunes collection, which introduced new songs to Reform congregations, and Shireinu Volume I prints it among the many Oseh Shalom settings for the end of the service.', 'ai'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'Oseh Shalom', 'Noam Katz', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Noam Katz''s setting of “Oseh Shalom,” recorded on his album Mirembe, whose title is the Luganda word for peace. Katz, a Reform songwriter and educator, has worked with the Abayudaya Jewish community of Uganda, and African musical styles shape much of his music.', 'ai'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'Oseh Shalom', 'Charlie Kramer', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Charlie Kramer''s setting of the prayer for peace that closes the Amidah and the Kaddish, released as the single “Bring It Down (Oseh Shalom)” and printed in Shireinu Volume II. The title asks for peace to be brought down from the heavens to the people below.', 'ai'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'Oseh Shalom', 'Chava Mirel', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Chava Mirel''s setting of “Oseh Shalom,” the closing prayer for peace of the Amidah and the Kaddish, printed in Shireinu Volume II. Mirel is a singer and songwriter active in contemporary Jewish prayer music, including recordings with Deborah Sacks Mintz.', 'ai'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'Oseh Shalom', 'Debbie Pinto', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Debbie Pinto''s setting of “Oseh Shalom,” the prayer for peace that closes the Amidah and the Kaddish, printed in the first Shireinu volume among more than a dozen melodies for the same words in the T''filat halev section of the Shabbat evening service.', 'ai'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'Oseh Shalom', 'Benjie Ellen Schiller', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Cantor Benjie Ellen Schiller''s setting of “Oseh Shalom,” the closing prayer for peace of the Amidah and the Kaddish, printed in Shireinu Volume II and recorded as “Oseh Shalom – Schiller” for the book''s audio supplement. Schiller has long taught at Hebrew Union College''s cantorial school.', 'ai'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'Oseh Shalom', 'Judith Silver', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'Judith Silver''s setting of “Oseh Shalom,” the closing prayer for peace of the Amidah and the Kaddish. She recorded it on her album gathering, and Shireinu Volume II prints it in the T''filat halev section of the Shabbat evening service.', 'ai'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'Oseh Shalom', 'Traditional Spanish and Portuguese', null, null, '5e515c7c-8656-4e2e-8b01-411f08ba0551', 'writers', null, 'exact', null, null, null, 'A traditional melody for “Oseh Shalom” from the Spanish and Portuguese (Western Sephardic) tradition, the rite of the old Sephardic congregations of Amsterdam, London and New York. Shireinu Volume II prints it among the T''filat halev settings, offering a Sephardic alternative to the many modern Ashkenazi-world melodies.', 'ai'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'Mi Shebeirach', 'Debbie Friedman', null, null, '312dcbe6-45a0-540b-8359-69376f4db641', 'writers', 1987, 'exact', null, null, null, 'Debbie Friedman and Drorah Setel wrote this Hebrew and English prayer for healing in October 1987; it was first sung at a Simchat Hochmah service at Congregation Ner Tamid. Friedman recorded it on And You Shall Be a Blessing (1989). It spread through CAJE conferences and is sung in many North American congregations.', 'ai'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'Mi Shebeirach', 'Lisa Levine', null, null, '312dcbe6-45a0-540b-8359-69376f4db641', 'writers', null, 'exact', null, null, null, 'Cantor Lisa Levine''s setting of the Mi Shebeirach prayer for healing, recorded as “MiSheberach” on her album Reaching for Peace. Levine, a Reform cantor and composer, is also known for Yoga Shalom, which combines prayer music with yoga practice.', 'ai'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'Mi Shebeirach', 'Becky Mann', null, null, '312dcbe6-45a0-540b-8359-69376f4db641', 'writers', null, 'exact', null, null, null, 'Becky Mann''s setting of the Mi Shebeirach prayer for healing, which Shireinu Volume II links to Moses'' plea in Numbers 12:13, “El na refa na la.” She recorded it on her album Captives of Hope, and it is on the Shireinu Volume II audio supplement.', 'ai'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'Mi Shebeirach', 'Craig Taubman', null, null, '312dcbe6-45a0-540b-8359-69376f4db641', 'writers', null, 'exact', null, null, null, 'Craig Taubman''s setting of the Mi Shebeirach prayer for healing, recorded as “Mee Shebayrach” on One Shabbat Morning (2002), the morning companion to his Friday Night Live service music for Sinai Temple in Los Angeles. One Shabbat Morning also became a monthly service at Adat Ari El.', 'ai'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'El Na Refa Na La', 'Debbie Friedman', null, null, 'ee217d8a-3e54-5763-9d91-723871a86fdf', 'writers', null, 'exact', null, null, null, 'Debbie Friedman''s setting of Numbers 12:13, Moses'' five-word prayer for his sister Miriam, “please God, heal her,” the shortest prayer in the Torah. Shireinu Volume I prints it with the healing prayers; Friedman''s music for healing services, including her Mi Shebeirach, made such prayers common in Reform worship.', 'ai'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'El Na Refa Na La', 'Or Zohar', null, null, 'ee217d8a-3e54-5763-9d91-723871a86fdf', 'writers', null, 'exact', null, null, null, 'Or Zohar''s setting of Numbers 12:13, Moses'' brief prayer for Miriam''s healing. The duo Feliza & Or Zohar recorded it on Mikolot Mayim and again, with English words as “El Na Refa Na La (Serenity Prayer),” on Ahavat Olam. Shireinu Volume II prints it with the healing prayers.', 'ai'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'Aleinu', 'Julius Chajes', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', null, 'exact', null, null, null, 'Julius Chajes''s setting of “Aleinu,” the prayer that closes every service, in Shireinu Volume I. Chajes (1910–1985), born in Lwów, worked in Vienna and Palestine before settling in Detroit in 1938, where he directed music at the Jewish Community Center and Temple Beth El.', 'ai'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'Aleinu', 'Ellen Dreskin, Dan Nichols', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', 2018, 'circa', null, null, null, 'Ellen Dreskin and Dan Nichols wrote this setting of “Aleinu L''shabei-ach” around 2018, with English words that, in Nichols''s description, unpack the prayer''s themes of responsibility and the world''s need for action. It is published as sheet music and printed in Shireinu Volume II.', 'ai'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'Aleinu', 'Michael Isaacson', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', null, 'exact', null, null, null, 'Michael Isaacson''s setting of “Aleinu,” the closing prayer of every service, which ends with Zechariah 14:9, “on that day the Lord shall be one.” Isaacson, an American composer and conductor of Reform synagogue music, is known for choral and congregational settings of the liturgy.', 'ai'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'Aleinu', 'Salomon Sulzer', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', null, 'exact', null, null, null, 'Salomon Sulzer (1804–1890), cantor of Vienna''s Seitenstettengasse synagogue, wrote this setting of “Aleinu” for his reformed choral service, collected in Schir Zion. His harmonized melodies shaped synagogue music across Central Europe and America, and Shireinu Volume I prints it for the close of the service.', 'ai'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'Va''anachnu Korim', 'Salomon Sulzer', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', null, 'exact', null, null, null, 'Salomon Sulzer''s melody for “Va''anachnu korim,” the line of Aleinu where the congregation bows before God. It is the familiar melody for this line in Reform and Conservative synagogues in North America, and Shireinu Volume I prints it on its own after the full Aleinu settings.', 'ai'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'Shehu Noteh Shamayim', 'Traditional', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', null, 'exact', null, null, null, 'A traditional melody for “Shehu noteh shamayim,” the line of Aleinu that praises the One who spread out the heavens and founded the earth. Shireinu Volume I prints it as the continuation after “Va''anachnu korim,” so congregations can sing the passage straight through.', 'ai'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'Vahasheivota / V''ne''emar', 'Shir Meira Feit, Israel Goldfarb', null, null, 'db4fb478-1cad-58c6-a2e7-b6ae8062afe3', 'writers', null, 'exact', null, null, null, 'A pairing of two melodies for the end of Aleinu: Shir Meira Feit''s “Vehasheivota,” from her Lah songbook, and the Goldfarb brothers'' melody for “V''ne''emar,” the closing verse from Zechariah 14:9. Shireinu Volume II prints them together so congregations move from one into the other.', 'ai'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'Adon Olam', 'Loui Dobin', null, null, 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'writers', null, 'exact', null, null, null, 'Loui Dobin''s setting of “Adon Olam,” the medieval hymn of God''s eternity that closes the Shabbat evening service in the Ashkenazi rite. Shireinu Volume I prints it among several melodies, from Israeli and camp settings to traditional Sephardic and Djerban tunes.', 'ai'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'Adon Olam', 'Traditional', null, null, 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'writers', null, 'exact', null, null, null, 'A traditional melody for “Adon Olam,” the hymn of God''s eternity that closes the Shabbat evening service in the Ashkenazi rite and is sung in weekday and Sabbath services. Shireinu Volume I prints it alongside composed settings so congregations have a familiar tune for the end of the service.', 'ai'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'Adon Olam', 'Traditional Sephardic', null, null, 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'writers', null, 'exact', null, null, null, 'A traditional Sephardic melody for “Adon Olam,” the hymn of God''s eternity. Sephardic communities sing the hymn at different points of the service than Ashkenazim, and Shireinu Volume II prints this tune among its settings for the end of the Shabbat evening service.', 'ai'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'Adon Olam', 'Traditional Tunisian (Djerba)', null, null, 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'writers', null, 'exact', null, null, null, 'A traditional melody for “Adon Olam” from the Jewish community of Djerba, the Tunisian island whose community is one of the oldest continuous Jewish settlements in North Africa. Shireinu Volume II includes it among its Adon Olam settings, widening the service''s repertoire beyond Ashkenazi tunes.', 'ai'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'Adon Olam', 'Sol Zim', null, null, 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa', 'writers', null, 'exact', null, null, null, 'Cantor Sol Zim''s setting of “Adon Olam,” recorded on his album Friday Night Chai: A Musical and Spiritual Journey. The Milken Archive of Jewish Music included the recording, with the Hollis Hills Jewish Center choir, in its Sabbath Eve collection.', 'ai'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'Ein Keloheinu', 'Shlomo Carlebach', null, null, 'ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'writers', null, 'exact', null, null, null, 'Shlomo Carlebach''s melody for “Ein Keloheinu,” the hymn of praise sung near the end of Shabbat services. Carlebach recorded it on several albums, including Days Are Coming, and his upbeat, singalong tunes spread through his concerts and the communities he founded into synagogues of every denomination.', 'ai'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'Ein Keloheinu', 'Steve Dropkin', null, null, 'ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'writers', null, 'exact', null, null, null, 'Steve Dropkin''s setting of “Ein Keloheinu,” the hymn of praise that asks who is like our God. Shireinu Volume I prints it among four melodies for the hymn, from Freudenthal''s nineteenth-century German tune and a Sephardic melody to Carlebach''s and this one.', 'ai'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'Ein Keloheinu', 'Julius Freudenthal', null, null, 'ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'writers', null, 'exact', null, null, null, 'Julius Freudenthal, music director in Braunschweig, wrote this melody for a new collection of German synagogue choral music; he was named as composer from the third edition in 1853. Adapted by Lewandowski and others, it became the melody most American congregations know.', 'ai'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'Ein Keloheinu', 'Traditional Sephardic', null, null, 'ebc1411a-bd97-5355-96ec-c6e055c3e23e', 'writers', null, 'exact', null, null, null, 'A traditional Sephardic melody for “Ein Keloheinu,” the hymn of praise that Sephardic communities sing in the weekday morning service as well as on Shabbat and festivals. Shireinu Volume II prints it beside the familiar Ashkenazi-world melodies.', 'ai')
  on conflict (id) do nothing;

  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Moshe Jacobson'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5fd5472a-135d-4c27-b670-3a996eceee46'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, 'Minor'), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Moshe Jacobson''s melody for Psalm 133:1 is one of the settings printed in the Reform movement''s Gates of Song (1987), where Hymnary.org records it in D minor with an arrangement by C. Davidson. Sheet music elsewhere credits the tune to Jacobson-Drozi, the form Shireinu I uses, and it is widely sung at camps and community gatherings.'), updated_at = now()
  where id = '85d38e8f-6855-498d-805f-aae3a43a6c7b';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Ehud Zweig, Sara Zweig'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '94d68f99-5253-40da-96a7-e52394a3a033'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Ehud and Sara Zweig wrote this melody for the piyyut attributed to Elazar Azikri, the 16th-century Safed kabbalist whose poem opens many Friday evening gatherings. Shireinu I prints it among the songs for Kabbalat Panim, and SingJam already lists it as the Zweigs'' setting.'), updated_at = now()
  where id = 'b08cee1d-006d-499f-8b1b-6319633ca822';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Shmuel Brazil'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '059af035-92c9-43f7-b9aa-daabf97d8601'::uuid), first_line = coalesce(first_line, 'Shalom aleichem malachei hasharet'),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Rabbi Shmuel Brazil wrote the melody for the third Regesh album, the Shabbat volume of the series he began with Abish Brodt in 1983. It is the faster, upbeat alternative to the slow Goldfarb tune and is widely sung at Shabbat tables; Yaakov Shwekey is among the singers who recorded it.'), updated_at = now()
  where id = '232d1921-6af8-4f7b-88f1-165cd5cd336c';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Israel Goldfarb'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '059af035-92c9-43f7-b9aa-daabf97d8601'::uuid), first_line = coalesce(first_line, 'Shalom aleichem malachei hasharet'),
    year_written_precision = case when year_written is null and 1918::int is not null then 'exact' else year_written_precision end,
    year_written = coalesce(year_written, 1918::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Rabbi Israel Goldfarb wrote the melody in May 1918 on the Columbia University campus and published it that year in Friday Evening Melodies, compiled with his brother Samuel. It became the standard slow Ashkenazi tune, so widely sung that, as Goldfarb wrote in 1963, many assumed it was ancient.'), updated_at = now()
  where id = '67a7f24f-ec5c-4152-a7ef-7ac95ba0375b';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Jeff Klepper, Dan Freelander'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, 'db591fb4-107f-4805-a782-db4782346dad'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and 1974::int is not null then 'circa' else year_written_precision end,
    year_written = coalesce(year_written, 1974::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Jeff Klepper and Dan Freelander wrote this melody for the evening Amidah''s prayer for peace around 1974, before they performed as Kol B''Seder. It spread from NFTY and Reform summer camps into synagogues and is one of the most widely sung Shalom Rav settings in liberal congregations.'), updated_at = now()
  where id = '84a3d31d-bc7b-4a72-b4b6-274eaf0f558c';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Debbie Friedman'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5e515c7c-8656-4e2e-8b01-411f08ba0551'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'One of two Debbie Friedman melodies for “Oseh Shalom,” the closing line of the Amidah and the Kaddish, both in Shireinu Volume I. Friedman recorded an “Oseh Shalom” on several albums, including Debbie Friedman at Carnegie Hall (1996), and her settings spread through Reform camps and congregations.'), updated_at = now()
  where id = '4ea820ab-db2d-4fbc-baf7-f35ade78e4a5';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Nurit Hirsh'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5e515c7c-8656-4e2e-8b01-411f08ba0551'::uuid), first_line = coalesce(first_line, 'Oseh shalom bimromav'),
    year_written_precision = case when year_written is null and 1969::int is not null then 'exact' else year_written_precision end,
    year_written = coalesce(year_written, 1969::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Nurit Hirsh wrote this melody for the first Israeli Hasidic Song Festival in 1969, where Yigal Bashan sang it. It became the best-known modern setting of the Amidah and Kaddish''s closing prayer for peace, sung in synagogues, schools and camps across denominations and around the world.'), updated_at = now()
  where id = 'd7928174-cd0e-49ba-b4a5-16cd0a41b3a1';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Elana Jagoda'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5e515c7c-8656-4e2e-8b01-411f08ba0551'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Elana Jagoda''s setting of “Oseh Shalom,” recorded in 2010 and taught in Jewish schools and family services; Jewish Learning Matters publishes it with teaching materials. Jagoda, a songwriter and Jewish educator, writes much of her music for children, families and congregational singing.'), updated_at = now()
  where id = '617310df-6a07-4301-bad4-77a48643475f';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Jeff Klepper'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5e515c7c-8656-4e2e-8b01-411f08ba0551'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Jeff Klepper''s melody for “Oseh Shalom,” the closing line of the Kaddish and the Amidah. NFTY recorded it, and his own recording is on Yom Chadash: A New Day (1995). It is also published as “Oseh Shalom (Grant Peace),” with English words alongside the Hebrew.'), updated_at = now()
  where id = '679a5c40-0db7-42e6-8dab-35ac376dca2a';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Michael Hunter Ochs'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5e515c7c-8656-4e2e-8b01-411f08ba0551'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Michael Hunter Ochs''s setting of “Oseh Shalom,” recorded in 2019 with Walt Whitman and the Soul Children of Chicago, a gospel youth choir, bringing a gospel sound to the prayer for peace that closes the Amidah and the Kaddish. Shireinu Volume II prints it among the T''filat halev settings.'), updated_at = now()
  where id = '58ca8ab2-0e89-45b2-8284-53705b329f22';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Yoel Sykes'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, '5e515c7c-8656-4e2e-8b01-411f08ba0551'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and null::int is not null then null else year_written_precision end,
    year_written = coalesce(year_written, null::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Yoel Sykes wrote this melody for Nava Tehila, the Jewish Renewal community in Jerusalem known for its original prayer music; a wordless refrain follows the words. The studio recording is on the community''s second album, Waking Heart (2013), and Shireinu Volume II prints it among its Oseh Shalom settings.'), updated_at = now()
  where id = '1f45c7ad-61dc-4e30-bda4-314df0a5bb02';
  update public.songs set
    display_artist = coalesce(nullif(display_artist, ''), 'Uzi Hitman'), card_line = coalesce(card_line, 'writers'),
    text_id = coalesce(text_id, 'fd09fce2-1d41-4073-93df-b2c1c6e24cfa'::uuid), first_line = coalesce(first_line, null),
    year_written_precision = case when year_written is null and 1976::int is not null then 'exact' else year_written_precision end,
    year_written = coalesce(year_written, 1976::int),
    meter = coalesce(meter, null), tonality = coalesce(tonality, null), vibe = coalesce(vibe, null),
    notes_source = case when nullif(notes, '') is null then 'ai' else notes_source end,
    notes = coalesce(nullif(notes, ''), 'Uzi Hitman''s melody for “Adon Olam,” written in 1976 and sung at that year''s Israeli Hasidic Song Festival. Its bright, rhythmic tune made it a favorite in Israel and abroad, and it is widely sung at the end of services and at summer camps.'), updated_at = now()
  where id = '47625fe8-fd2e-432f-a2ed-d788dbe9e9df';

  insert into public.song_alternate_titles (song_id, title)
  select v.song_id::uuid, v.title from (values
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'Candle Blessing'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'Kindling the Sabbath Lights'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'Hadlakat Neirot'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'הדלקת נרות'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'Candle Blessing'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'Hadlakat Neirot'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'הדלקת נרות'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'Kiddush for Shabbat Evening'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'Friday Night Kiddush'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'קידוש'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'Hineih Mah Tov'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'Hinei Mah Tov'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'Hine Ma Tov'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'הנה מה טוב'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Hineih Mah Tov'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Hinei Mah Tov'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Hine Ma Tov'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'הנה מה טוב'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Hineih Mah Tov (Light Up the World)'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'Hineih Mah Tov'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'Hinei Mah Tov'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'Hine Ma Tov'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'הנה מה טוב'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'Hineih Mah Tov'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'Hinei Mah Tov'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'Hine Ma Tov'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'הנה מה טוב'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'Hineih Mah Tov'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'Hinei Mah Tov'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'Hine Ma Tov'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'הנה מה טוב'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'Hineih Mah Tov'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'Hinei Mah Tov'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'Hine Ma Tov'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'הנה מה טוב'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'Hineih Mah Tov'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'Hinei Mah Tov'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'Hine Ma Tov'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'הנה מה טוב'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'We Are Together'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'Hineih Mah Tov'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'Hinei Mah Tov'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'Hine Ma Tov'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'הנה מה טוב'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'Hineih Mah Tov'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'Hinei Mah Tov'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'Hine Ma Tov'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'הנה מה טוב'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'Hineih Mah Tov'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'Hinei Mah Tov'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'Hine Ma Tov'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'הנה מה טוב'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'Hineih Mah Tov'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'Hinei Mah Tov'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'Hine Ma Tov'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'הנה מה טוב'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'Hineih Mah Tov'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'Hinei Mah Tov'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'Hine Ma Tov'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'הנה מה טוב'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'Hineih Mah Tov'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'Hinei Mah Tov'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'Hine Ma Tov'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'הנה מה טוב'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'Mah Yafeh Hayom'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'Ma Yafe Hayom'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'מה יפה היום'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'Y''did Nefesh'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'ידיד נפש'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'Y''did Nefesh'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'ידיד נפש'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'Y''did Nefesh'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'ידיד נפש'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Bo-i Chalah'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Bo''i Kalah'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Boi Kallah'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Boee Kala'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'בואי כלה'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'דודי לי'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'Ani L''dodi'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'דודי לי'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'דודי לי'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'Ki Eshm''rah Shabbat'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'Ki Eshmera Shabbat'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'כי אשמרה שבת'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'Eileh Chamdah Libi'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'Eileh Chamda Libi'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'אלה חמדה לבי'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'Eileh Chamdah Libi'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'אלה חמדה לבי'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'L''chu N''ran''nah'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'Lechu Neranena'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'L''chu Neranena'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'לכו נרננה'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'L''chu N''ran''nah'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'Lechu Neranena'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'L''chu Neranena'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'לכו נרננה'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'L''chu N''ran''nah'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'Lechu Neranena'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'L''chu Neranena'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'לכו נרננה'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'Lechu'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'L''chu N''ran''nah'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'Lechu Neranena'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'L''chu Neranena'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'לכו נרננה'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'N''kadmah Fanav'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'נקדמה פניו'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'Shir Chadash'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'Shiru LaAdonai Shir Chadash'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'שירו לה'' שיר חדש'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'Shir Chadash'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'Shiru LaAdonai Shir Chadash'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'שירו לה'' שיר חדש'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'Shiru LaAdonai'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'Shiru Ladonai'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'שירו לה'''),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'Shiru LaAdonai'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'Shiru Ladonai'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'שירו לה'''),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'Shiru LaAdonai'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'Shiru Ladonai'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'שירו לה'''),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'Yism''chu HaShamayim'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'Yismechu'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'Yismechu HaShamayim'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'ישמחו השמים'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'Yism''chu HaShamayim'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'Yismechu'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'Yismechu HaShamayim'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'ישמחו השמים'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'Yaaloz Sadai'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'Ya''aloz Saddai'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'יעלוז שדי'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'Or Zaru''a'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'אור זרוע'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'Or Zaru''a'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'אור זרוע'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'Or Zaru''a'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'אור זרוע'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'Or Zaru''a'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'אור זרוע'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'Hari-u'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'Hariu'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'הריעו'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'Hari-u'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'Hariu'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'הריעו'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'Zam''ru L''Adonai'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'Zamru LaAdonai'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'זמרו לה'''),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'Zam''ru L''Adonai'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'Zamru LaAdonai'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'זמרו לה'''),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'Zam''ru L''Adoshem'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'Zam''ru L''Adonai'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'Zamru LaAdonai'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'זמרו לה'''),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'Rom''mu'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'Romimu'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'רוממו'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'Rom''mu'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'Romimu'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'רוממו'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'Rom''mu'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'Romimu'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'רוממו'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'Adonai Oz L''amo Yiten'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'Adonai Oz (Y''vareich et Amo)'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'ה'' עוז לעמו יתן'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'Adonai Oz L''amo Yiten'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'Adonai Oz (Y''vareich et Amo)'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'ה'' עוז לעמו יתן'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'L''chah Dodi'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'לכה דודי'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'L''cha Dodi'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'Lekhah Dodi'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'L''chah Dodi'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'לכה דודי'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'L''cha Dodi'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'Lekhah Dodi'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'L''chah Dodi'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'לכה דודי'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'L''cha Dodi'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'Lekhah Dodi'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'L''chah Dodi'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'לכה דודי'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'L''cha Dodi'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'Lekhah Dodi'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'L''chah Dodi'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'לכה דודי'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'L''cha Dodi'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'Lekhah Dodi'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'L''chah Dodi'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'לכה דודי'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'L''cha Dodi'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'Lekhah Dodi'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'L''chah Dodi'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'לכה דודי'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'L''cha Dodi'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'Lekhah Dodi'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'L''chah Dodi'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'לכה דודי'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'L''cha Dodi'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'Lekhah Dodi'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'L''chah Dodi'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'לכה דודי'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'L''cha Dodi'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'Lekhah Dodi'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'L''chah Dodi'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'לכה דודי'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'L''cha Dodi'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'Lekhah Dodi'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'L''chah Dodi'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'לכה דודי'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'L''cha Dodi'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'Lekhah Dodi'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'L''chah Dodi'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'לכה דודי'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'L''cha Dodi'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'Lekhah Dodi'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'L''chah Dodi'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'לכה דודי'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'L''cha Dodi'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'Lekhah Dodi'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'L''chah Dodi'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'לכה דודי'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'L''cha Dodi'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'Lekhah Dodi'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'L''chah Dodi'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'לכה דודי'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'L''cha Dodi'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'Lekhah Dodi'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'L''chah Dodi'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'לכה דודי'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'L''cha Dodi'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'Lekhah Dodi'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'L''chah Dodi'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'לכה דודי'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'L''cha Dodi'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'Lekhah Dodi'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'Bo-i Chalah'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'Bo''i Kalah'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'Boi Kallah'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'Boee Kala'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'בואי כלה'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'Bo-i Chalah'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'Bo''i Kalah'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'Boi Kallah'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'Boee Kala'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'בואי כלה'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'Mizmor Shir'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'מזמור שיר ליום השבת'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'Psalm 92'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'Mizmor Shir'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'מזמור שיר ליום השבת'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'Psalm 92'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'Mizmor Shir'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'מזמור שיר ליום השבת'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'Psalm 92'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'M''kom Binah'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'Makom Bina'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'מְקוֹם בִּינָה'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'Tov Lehodot'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'Tov L''hodos'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'טוֹב לְהֹדוֹת'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'Tov Lehodot'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'טוֹב לְהֹדוֹת'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'Tov Lehodot'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'טוֹב לְהֹדוֹת'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'Tov Lehodot'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'טוֹב לְהֹדוֹת'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'Mah Gadlu'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'מַה־גָּדְלוּ'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'Mah Gadlu'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'מַה־גָּדְלוּ'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'Tzaddik Katamar'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'Tsadik Katamar'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'צַדִּיק כַּתָּמָר'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'Tzaddik Katamar'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'Tsadik Katamar'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'צַדִּיק כַּתָּמָר'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'Adonai Malakh'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'יְהוָה מָלָךְ'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'Mikolot Mayim'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'Me''kolot Mayim Rabim'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'מִקֹּלוֹת מַיִם רַבִּים'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'Sholom Aleichem'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'שָׁלוֹם עֲלֵיכֶם'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'שָׁלוֹם עֲלֵיכֶם'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'Sholom Aleichem'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'שָׁלוֹם עֲלֵיכֶם'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'שָׁלוֹם עֲלֵיכֶם'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'שָׁלוֹם עֲלֵיכֶם'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'Sholom Aleichem'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'שָׁלוֹם עֲלֵיכֶם'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'שָׁלוֹם עֲלֵיכֶם'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'Le''eila'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'L''eila Min Kol Birchata'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'לְעֵֽלָּא'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'Lamdeini / Bar''chu'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'Lamdeni / Barchu'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'לַמְּדֵנִי / בָּרְכוּ'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'Lamdeini Elohai'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'Lamdeni'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'לַמְּדֵנִי'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'Bar''chu'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'Barechu'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'בָּרְכוּ'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'Bar''chu'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'Barechu'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'בָּרְכוּ'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'Bar''chu'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'Barechu'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'בָּרְכוּ'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'Bar''chu'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'Barechu'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'בָּרְכוּ'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'Bar''chu'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'Barechu'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'בָּרְכוּ'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'Bar''chu'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'Barechu'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'בָּרְכוּ'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'Bar''chu / Maariv Aravim'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'Barchu / Maariv Aravim'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'בָּרְכוּ / מַעֲרִיב עֲרָבִים'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'Bar''chu'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'Barechu'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'בָּרְכוּ'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'Bo'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'Maariv Aravim'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'מַעֲרִיב עֲרָבִים'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'Ahava Rabba / Ahavat Olam'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'אַהֲבַת עוֹלָם'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'Ahavas Olam'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'אַהֲבַת עוֹלָם'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'Ahavas Olam'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'אַהֲבַת עוֹלָם'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'Ahavas Olam'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'אַהֲבַת עוֹלָם'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'Ahavas Olam'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'אַהֲבַת עוֹלָם'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'Ahavas Olam'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'אַהֲבַת עוֹלָם'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'Ahavas Olam'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'Ashreinu / Sh''ma'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'אַשְׁרֵינוּ / שְׁמַע'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'Bedtime Sh''ma'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'The Bedtime Sh''ma'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'Sh''ma'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'Shema Yisrael'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'Sh''ma Yisrael'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'שְׁמַע יִשְׂרָאֵל'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Sh''ma'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Shema Yisrael'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Sh''ma Yisrael'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'שְׁמַע יִשְׂרָאֵל'),
    ('72557160-c862-5762-9353-7c1016464130', 'Sh''ma'),
    ('72557160-c862-5762-9353-7c1016464130', 'Shema Yisrael'),
    ('72557160-c862-5762-9353-7c1016464130', 'Sh''ma Yisrael'),
    ('72557160-c862-5762-9353-7c1016464130', 'שְׁמַע יִשְׂרָאֵל'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'Sh''ma'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'Shema Yisrael'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'Sh''ma Yisrael'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'שְׁמַע יִשְׂרָאֵל'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'Sh''ma / V''ahavta'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'Shema and V''ahavta'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'שְׁמַע / וְאָהַבְתָּ'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'V''ahavta (Isaacson)'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'ואהבת'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'ואהבת'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'Emet Ve''emunah'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'Emet V''emunah'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'אמת ואמונה'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'Mi Chamochah'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'מי כמכה'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'Mi Chamochah'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'מי כמכה'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'Mi Chamochah'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'מי כמכה'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'Mi Chamochah'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'מי כמכה'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'Mi Chamochah'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'מי כמכה'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'Mi Chamocha'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'Mi Chamochah'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'מי כמכה'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'Mi Chamochah'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'מי כמכה'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'Mi Chamochah'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'מי כמכה'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'Mi Chamochah'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'מי כמכה'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'Mi Chamochah'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'מי כמכה'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'Mi Chamochah'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'מי כמכה'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'Mi Chamochah'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'מי כמכה'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'Mi Chamochah'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'מי כמכה'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'Mi Chamochah'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'מי כמכה'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'Mi Chamochah'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'מי כמכה'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'Freedom (Mi Chamocha)'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'Mi Chamochah'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'מי כמכה'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'Mi Chamochah'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'מי כמכה'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'Mi Khamokha'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'Mi Chamochah'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'מי כמכה'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'Mi Chamochah'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'מי כמכה'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'Mi Khamokha'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'Mi Chamochah'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'מי כמכה'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'Mi Chamochah'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'מי כמכה'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'Mi Chamochah'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'מי כמכה'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'Mi Chomocho'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Hashkiveinu'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'השכיבנו'),
    ('7b790363-a590-5392-8321-459449c202e3', 'השכיבנו'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'השכיבנו'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'השכיבנו'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'השכיבנו'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'השכיבנו'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'השכיבנו'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'השכיבנו'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'השכיבנו'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'השכיבנו'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'Hashkivenu'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'Ufros Aleinu Sukat Sh''lomecha'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'ופרוש עלינו'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'HaPoreis Sukat Shalom'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'Haporeis Sukkat Shalom'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'הפורש סכת שלום'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'HaPoreis Sukat Shalom'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'Haporeis Sukkat Shalom'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'הפורש סכת שלום'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'V''sham''ru'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'ושמרו'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'V''sham''ru'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'ושמרו'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'V''sham''ru'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'ושמרו'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'V''sham''ru'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'ושמרו'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'V''sham''ru'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'ושמרו'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'V''sham''ru'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'ושמרו'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'V''sham''ru'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'ושמרו'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'Yism''chu V''mal''chut''cha'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'Yismechu'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'Yism''chu'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'ישמחו במלכותך'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'Yism''chu V''mal''chut''cha'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'Yismechu'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'Yism''chu'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'ישמחו במלכותך'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'Yism''chu V''mal''chut''cha'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'Yismechu'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'Yism''chu'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'ישמחו במלכותך'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'Yism''chu V''mal''chut''cha'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'Yismechu'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'Yism''chu'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'ישמחו במלכותך'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'Adonai S''fatai'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'אדני שפתי תפתח'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'אדני שפתי תפתח'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'אדני שפתי תפתח'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'אדני שפתי תפתח'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'אדני שפתי תפתח'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'אדני שפתי תפתח'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'אדני שפתי תפתח'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'אדני שפתי תפתח'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'Avot'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'Avot V''Imahot'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'אבות ואמהות'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'G''vurot'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'גבורות'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'אתה קדוש'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'Yah Anah Emtzaacha'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'יה אנה אמצאך'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'Yah Ana Emtza''cha'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'Yah Anah Emtzaacha'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'יה אנה אמצאך'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'Yah Ana Emtza''cha'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'R''tzeih'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'רצה'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'Retzei'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'מודים אנחנו לך'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'Modim'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'מודים אנחנו לך'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'Modim'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'מודים אנחנו לך'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'Modim'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'מודים אנחנו לך'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'Modim'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'מודים אנחנו לך'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'Modim'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'שלום רב'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'שלום רב'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'שלום רב'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'Lo Yisa Goi'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'לא ישא גוי'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'Lo Yissa Goy'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'Lo Yisa Goi'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'לא ישא גוי'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'Lo Yissa Goy'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'Anymore (Lo Yisa Goi)'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Elohai, N''tzor'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'אלהי נצור'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Elohai Netzor'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'Yih''yu L''ratzon'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'יהיו לרצון'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'Yihyu Leratzon'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'Yih''yu L''ratzon'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'יהיו לרצון'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'Yihyu Leratzon'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'Yih''yu L''ratzon'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'יהיו לרצון'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'Yihyu Leratzon'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'Yih''yu L''ratzon'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'יהיו לרצון'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'Yihyu Leratzon'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'Yih''yu L''ratzon / Oseh Shalom'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'Meditation (Yih''yu L''ratzon – Oseh Shalom)'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'Yih''yu L''ratzon'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'יהיו לרצון'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'Yihyu Leratzon'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'Yih''yu L''ratzon'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'יהיו לרצון'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'Yihyu Leratzon'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'עושה שלום'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'Oseh Shalom Bimromav'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'עושה שלום'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'Oseh Shalom Bimromav'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'עושה שלום'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'Oseh Shalom Bimromav'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'עושה שלום'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'Oseh Shalom Bimromav'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'עושה שלום'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'Oseh Shalom Bimromav'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'עושה שלום'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'Oseh Shalom Bimromav'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'עושה שלום'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'Oseh Shalom Bimromav'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'עושה שלום'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'Oseh Shalom Bimromav'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'Bring It Down (Oseh Shalom)'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'עושה שלום'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'Oseh Shalom Bimromav'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'עושה שלום'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'Oseh Shalom Bimromav'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'עושה שלום'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'Oseh Shalom Bimromav'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'עושה שלום'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'Oseh Shalom Bimromav'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'עושה שלום'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'Oseh Shalom Bimromav'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'עושה שלום'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'Oseh Shalom Bimromav'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'עושה שלום'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'Oseh Shalom Bimromav'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'מי שברך'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'Mi Sheberach'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'מי שברך'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'Mi Sheberach'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'MiSheberach'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'מי שברך'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'Mi Sheberach'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'מי שברך'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'Mi Sheberach'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'Mee Shebayrach'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'Eil Na R''fa Na Lah'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'אל נא רפא נא לה'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'El Na Refa Na Lah'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'Eil Na R''fa Na Lah'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'אל נא רפא נא לה'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'El Na Refa Na Lah'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'Aleinu L''shabei-ach'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'עלינו לשבח'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'Aleinu L''shabeiach'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'Aleinu L''shabei-ach'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'עלינו לשבח'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'Aleinu L''shabeiach'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'Aleinu L''shabei-ach'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'עלינו לשבח'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'Aleinu L''shabeiach'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'Aleinu L''shabei-ach'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'עלינו לשבח'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'Aleinu L''shabeiach'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'Vaanachnu'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'ואנחנו כורעים'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'Va''anachnu'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'שהוא נוטה שמים'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'Vahasheivota / V''ne-emar'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'Vehasheivota'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'V''ne''emar'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'והשבת אל לבבך / ונאמר'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'אדון עולם'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'אדון עולם'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'אדון עולם'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'אדון עולם'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'אדון עולם'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'אדון עולם'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'Ein K''Eloheinu'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'אין כאלהינו'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'Ein Kelohenu'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'Ein K''Eloheinu'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'אין כאלהינו'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'Ein Kelohenu'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'Ein K''Eloheinu'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'אין כאלהינו'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'Ein Kelohenu'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'Ein K''Eloheinu'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'אין כאלהינו'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'Ein Kelohenu')
  ) v(song_id, title)
  on conflict (song_id, title) do nothing;

  insert into public.song_composers (song_id, person_id)
  select distinct v.song_id::uuid, p.id from (values
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'Abraham W. Binder'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'Sol Zim'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'Louis Lewandowski'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'Charlie Kramer'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'Elana Arian'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Noah Aronson'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'Steve Dropkin'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'Marni Dropkin'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'David Ehrlich'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'Becky Mann'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'Jay Rapoport'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'Rick Recht'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'Emily Luhrs'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'Traditional'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'Traditional'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'Traditional'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'Steven Wynbrandt'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'Doni Zasloff'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'Eric Lindberg'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'Issachar Miron'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'Craig Taubman'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'Traditional'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Aviva Chernick'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Joel Schwartz'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'Nira Chen'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'Debbie Friedman'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'Steven Sher'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'Traditional'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'Noah Aronson'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'Traditional'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'Ken Chasen'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'Yoshi Zweiback'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'Mayta Cohen'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'Yosef Goldman'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'Reuven Sirotkin'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'Netanel Goldberg'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'Julie Silver'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'Craig Taubman'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'Shani Ben-Or'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'Boaz Dorot'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'Neta Rosner-Wachs'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'Yishai Holander'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'Neil F. Neimark'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'Artie Gumer'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'Faith Rogow'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'Craig Taubman'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'Traditional'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'Robert Weinberg'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'Wally Schachet-Briskin'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'Yoel Sykes'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'Navot Ben Barak'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'Jeff Klepper'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'Dan Nichols'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'Rick Recht'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'Traditional'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'Rina Epstein'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'Leon Sher'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'Noah Aronson'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'Suki Berry'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'Micha Biton'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'Joshua C. Cohen'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'Craig Taubman'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'Michel Twerski'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'Jeff Klepper'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'Dan Freelander'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'Daphna Rosenberg'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'Yoel Sykes'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'Elana Arian'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'Aaron Bensoussan'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'Debbie Friedman'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'Michael Isaacson'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'Moshe Laufer'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'Sheldon Low'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'Rick Recht'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'Abie Rotenberg'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'Shaul Yedidya Taub'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'Traditional'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'Traditional'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'Traditional'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'Traditional'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'Josh Warshawsky'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'Joey Weisenberg'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'Mordechai Zeira'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'Lior Ben-Hur'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'Moshe Shur'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'Kayla Dinis'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'Daphna Rosenberg'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'Traditional'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'Deborah Sacks Mintz'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'Yosef Aisenstark'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'Ken Chasen'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'Yoshi Zweiback'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'Ilan Glazer'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'Jeff Klepper'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'Dan Freelander'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'Shefa Gold'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'Michael Isaacson'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'Louis Lewandowski'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'Amitai Neeman'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'Alberto (Ze''ev) Malbergier'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'Daphna Rosenberg'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'Debbie Friedman'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'Daphna Rosenberg'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'David Shneyer'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'Traditional'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'Sol Zim'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'Eliana Light'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'Yonatan Niv'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'Benjie Ellen Schiller'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'Noah Aronson'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'Rob Aronson'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'Debbie Jacobson'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'Joel Libava'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'Rachelle Nelson'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'Ari Posner'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'Ben Siegel'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'Yoel Sykes'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'Craig Taubman'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'Chava Mirel'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'Natalie Young'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'Noam Katz'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'Marsha Attie'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'Noah Diamondstein'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'Debbie Friedman'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'Eric Mandell'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'Gabriel Mann'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'Piper Rose Mann'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'Craig Taubman'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'William Sharlin'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'Max Helfman'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'Jordan Franzel'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'Lisa Silverstein Tzur'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'Tzvika Pik'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Sam Powers'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Zach Powers'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'Meryl Rudy'),
    ('72557160-c862-5762-9353-7c1016464130', 'Beth Schafer'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'Salomon Sulzer'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'Debbie Friedman'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'Michael Isaacson'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'Julie Silver'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'Traditional'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'Elana Arian'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'Ilan Diamond'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'Isadore Freed'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'Debbie Friedman'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'Debbie Friedman'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'Lisa Glatzer Shenson'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'Jeff Klepper'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'Charlie Kramer'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'Lisa Levine'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'Mark Lipson'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'Sheldon Low'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'Hadar Orshalimy'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'Allan Naplan'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'Josh Nelson'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'Dan Nichols'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'Mason Cooper'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'Michael Hunter Ochs'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'Rick Recht'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'Hanna Tiferet Siegel'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'Richard Silverman'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'Daniel Singer'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'Traditional'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'Traditional'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'Sol Zim'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'Ellen Allard'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Noah Aronson'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Jodi Sufrin'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Daniel Singer'),
    ('7b790363-a590-5392-8321-459449c202e3', 'Steve Brodsky'),
    ('7b790363-a590-5392-8321-459449c202e3', 'Yoshi Zweiback'),
    ('7b790363-a590-5392-8321-459449c202e3', 'Larry Jonas'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'Michelle Citrin'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'Steve Dropkin'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'Debbie Friedman'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'Alan Goodis'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'Lisa Levine'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'Dan Nichols'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'Ian Simpson'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'Jeremy Sipe'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'Craig Taubman'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'Traditional'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'Stacy Beyer'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'Jeff Klepper'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'Andrew Bernard'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'Debbie Friedman'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'Jeff Klepper'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'Danny Maseng'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'Dan Nichols'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'Mason Cooper'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'Moshe Rothblum'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'Craig Taubman'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'Shlomo Katz'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'Jeff Klepper'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'Robbie Solomon'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'Traditional'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'Ellen Allard'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'Noah Aronson'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'Shani Ben-Or'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'Rina Epstein'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'Lucy Greenbaum'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'Charlie Kramer'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'Hanna Tiferet Siegel'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'Craig Taubman'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'Traditional'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'Adolf Katchko'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'Traditional'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'Beth Schafer'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'Sam Blustin'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'Ellen Dreskin'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'Dan Nichols'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'Julie Silver'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'Rene Cohen'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'Robert Weiner'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'Debbie Friedman'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'Jeff Klepper'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'Sally Neff'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'Julie Silver'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'Rosalie Will'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'David Goldstein'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'Alan Goodis'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'Elana Arian'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'Craig Taubman'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'Shalom Altman'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'Traditional'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'Jacob Spike Kraus'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Danny Maseng'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'Elana Arian'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'Michelle Citrin'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'Noah Diamondstein'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'Josh Nelson'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'Marshall Portnoy'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'Ian Silver'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'Julie Schorsch'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'Traditional'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'Debbie Friedman'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'Benjie Ellen Schiller'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'Elana Arian'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'Steve Dropkin'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'Noam Katz'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'Charlie Kramer'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'Chava Mirel'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'Debbie Pinto'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'Benjie Ellen Schiller'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'Judith Silver'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'Traditional'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'Debbie Friedman'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'Lisa Levine'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'Becky Mann'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'Craig Taubman'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'Debbie Friedman'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'Or Zohar'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'Julius Chajes'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'Ellen Dreskin'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'Dan Nichols'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'Michael Isaacson'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'Salomon Sulzer'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'Salomon Sulzer'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'Traditional'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'Shir Meira Feit'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'Israel Goldfarb'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'Samuel E. Goldfarb'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'Loui Dobin'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'Traditional'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'Traditional'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'Traditional'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'Sol Zim'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'Shlomo Carlebach'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'Steve Dropkin'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'Julius Freudenthal'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'Traditional')
  ) v(song_id, name)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  on conflict do nothing;

  insert into public.song_lyricists (song_id, person_id, part)
  select distinct v.song_id::uuid, p.id, 'added' from (values
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'Charlie Kramer'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'S. Halfi'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'Faith Rogow'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'Robert Weinberg'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'Wally Schachet-Briskin'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'Stacey Zisook Robinson'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'Noam Katz'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'Ellen Allard'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Chaim Stern'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'Jacob Spike Kraus'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'Debbie Friedman'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'Drorah Setel')
  ) v(song_id, name)
  join lateral (select id from public.people where name = v.name order by created_at limit 1) p on true
  on conflict do nothing;

  insert into public.song_tags (song_id, tag_id, context)
  select distinct v.song_id::uuid, t.id, v.context from (values
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'genre', 'Cantorial', 'general'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'form', 'Liturgical setting', 'general'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'community', 'Jewish', 'general'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'community', 'Reform', 'general'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'language', 'Hebrew', 'general'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'occasion', 'Shabbat', 'general'),
    ('6b499a12-82ed-58ef-9874-936cabf58d4b', 'culture', 'American', 'music'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'genre', 'Contemporary Jewish', 'general'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'form', 'Liturgical setting', 'general'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'community', 'Jewish', 'general'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'language', 'Hebrew', 'general'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'occasion', 'Shabbat', 'general'),
    ('585b718a-5d8c-5cf8-8e32-046960537387', 'culture', 'American', 'music'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'genre', 'Cantorial', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'form', 'Liturgical setting', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'community', 'Jewish', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'community', 'Ashkenazi', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'language', 'Hebrew', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('f5d295e5-88d8-5264-93a3-a19b0c581514', 'culture', 'German', 'music'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'genre', 'Children''s Music', 'general'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'community', 'Jewish', 'general'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'language', 'English', 'general'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8', 'culture', 'American', 'music'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'genre', 'Contemporary Jewish', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'form', 'Psalm setting', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'community', 'Jewish', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'community', 'Reform', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'language', 'Hebrew', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'theme', 'Unity', 'general'),
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'culture', 'American', 'music'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'genre', 'Contemporary Jewish', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'form', 'Psalm setting', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'community', 'Jewish', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'community', 'Reform', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'language', 'Hebrew', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'theme', 'Unity', 'general'),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'culture', 'American', 'music'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'genre', 'Contemporary Jewish', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'form', 'Psalm setting', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'community', 'Jewish', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'community', 'Reform', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'language', 'Hebrew', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'theme', 'Unity', 'general'),
    ('0c0f9265-14e3-58f5-953c-a30e8504355a', 'culture', 'American', 'music'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'genre', 'Contemporary Jewish', 'general'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'form', 'Psalm setting', 'general'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'community', 'Jewish', 'general'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'community', 'Reform', 'general'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'language', 'Hebrew', 'general'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('40a74c63-82af-5449-9434-46e3bff1ebda', 'theme', 'Unity', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'genre', 'Contemporary Jewish', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'form', 'Psalm setting', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'community', 'Jewish', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'community', 'Reform', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'language', 'Hebrew', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('85d38e8f-6855-498d-805f-aae3a43a6c7b', 'theme', 'Unity', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'genre', 'Contemporary Jewish', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'form', 'Psalm setting', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'community', 'Jewish', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'community', 'Reform', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'language', 'Hebrew', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('48f565df-3e3b-51e0-8693-ba912986d92c', 'theme', 'Unity', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'genre', 'Contemporary Jewish', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'form', 'Psalm setting', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'community', 'Jewish', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'community', 'Reform', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'language', 'Hebrew', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'theme', 'Unity', 'general'),
    ('b1940a28-4f9d-5060-ba03-e1583e3e5433', 'culture', 'American', 'music'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'genre', 'Contemporary Jewish', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'form', 'Psalm setting', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'community', 'Jewish', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'community', 'Reform', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'language', 'Hebrew', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'theme', 'Unity', 'general'),
    ('d10c1c57-6e13-52a5-9ed9-b8823feb5c68', 'culture', 'American', 'music'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'genre', 'Sacred', 'general'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'form', 'Psalm setting', 'general'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'community', 'Jewish', 'general'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'language', 'Hebrew', 'general'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('75c9377a-e06c-522a-861b-ead9986913ef', 'theme', 'Unity', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'genre', 'Sacred', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'form', 'Psalm setting', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'community', 'Jewish', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'community', 'Mizrahi', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'language', 'Hebrew', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('d4073954-e39b-58de-b031-e941702c6507', 'theme', 'Unity', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'genre', 'Sacred', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'form', 'Psalm setting', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'community', 'Jewish', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'language', 'Hebrew', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'theme', 'Unity', 'general'),
    ('1c968e6c-53f6-5412-9fae-62999f14af9a', 'culture', 'Turkish', 'music'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'genre', 'Contemporary Jewish', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'form', 'Psalm setting', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'community', 'Jewish', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'community', 'Reform', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'language', 'Hebrew', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'theme', 'Unity', 'general'),
    ('60688ef6-1df6-5ff9-9514-32726fd2928a', 'culture', 'American', 'music'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'genre', 'Children''s Music', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'form', 'Psalm setting', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'community', 'Jewish', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'community', 'Reform', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'language', 'Hebrew', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'theme', 'Unity', 'general'),
    ('43484d4d-5187-579c-a8d8-3c5b237d8018', 'culture', 'American', 'music'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'genre', 'Folk', 'general'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'community', 'Jewish', 'general'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'language', 'Hebrew', 'general'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'occasion', 'Shabbat', 'general'),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'culture', 'Israeli', 'music'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'genre', 'Contemporary Jewish', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'form', 'Piyyut', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'community', 'Jewish', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'community', 'Reform', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'language', 'Hebrew', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'theme', 'Love', 'general'),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'culture', 'American', 'music'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'genre', 'Sacred', 'general'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'form', 'Piyyut', 'general'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'community', 'Jewish', 'general'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'community', 'Hasidic', 'general'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'language', 'Hebrew', 'general'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('20b45b96-ec2f-5d21-bc9c-e171a35766db', 'theme', 'Love', 'general'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'genre', 'Contemporary Jewish', 'general'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'form', 'Piyyut', 'general'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'community', 'Jewish', 'general'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'language', 'Hebrew', 'general'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b08cee1d-006d-499f-8b1b-6319633ca822', 'theme', 'Love', 'general'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'genre', 'Contemporary Jewish', 'general'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'form', 'Piyyut', 'general'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'community', 'Jewish', 'general'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'community', 'Reform', 'general'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'language', 'Hebrew', 'general'),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'genre', 'Folk', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'form', 'Psalm setting', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'community', 'Jewish', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'language', 'Hebrew', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'theme', 'Love', 'general'),
    ('05014cc7-ef4b-5321-8668-fcb0652ef6a7', 'culture', 'Israeli', 'music'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'genre', 'Contemporary Jewish', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'form', 'Psalm setting', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'community', 'Jewish', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'community', 'Reform', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'language', 'Hebrew', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'theme', 'Love', 'general'),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'culture', 'American', 'music'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'genre', 'Contemporary Jewish', 'general'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'form', 'Psalm setting', 'general'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'community', 'Jewish', 'general'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'language', 'Hebrew', 'general'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f24057ad-0416-5232-b111-be5d7637b106', 'theme', 'Love', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'genre', 'Sacred', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'form', 'Zemer', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'community', 'Jewish', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'community', 'Iraqi', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'language', 'Hebrew', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5cd06fe9-f250-5511-ae23-a0c047bb3529', 'theme', 'Joy', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'genre', 'Contemporary Jewish', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'form', 'Piyyut', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'community', 'Jewish', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'community', 'Reform', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'language', 'Hebrew', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'theme', 'Love', 'general'),
    ('5ec84f37-9805-558a-a679-db88e7444e55', 'culture', 'American', 'music'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'genre', 'Sacred', 'general'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'form', 'Piyyut', 'general'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'community', 'Jewish', 'general'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'community', 'Hasidic', 'general'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'language', 'Hebrew', 'general'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14', 'theme', 'Love', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'genre', 'Contemporary Jewish', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'form', 'Psalm setting', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'community', 'Jewish', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'community', 'Reform', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'language', 'Hebrew', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'theme', 'Joy', 'general'),
    ('2a1b863a-8232-516d-bdd5-a7343189cc58', 'culture', 'American', 'music'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'genre', 'Contemporary Jewish', 'general'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'form', 'Psalm setting', 'general'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'community', 'Jewish', 'general'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'language', 'Hebrew', 'general'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('667b9440-65cc-5121-af59-bfbb48d0d4a7', 'theme', 'Joy', 'general'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'genre', 'Contemporary Jewish', 'general'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'form', 'Psalm setting', 'general'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'community', 'Jewish', 'general'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'language', 'Hebrew', 'general'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'theme', 'Joy', 'general'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'genre', 'Contemporary Jewish', 'general'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'form', 'Psalm setting', 'general'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'community', 'Jewish', 'general'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'language', 'Hebrew', 'general'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('230870ff-4201-5f2c-a2e3-edafa3e79ee1', 'theme', 'Joy', 'general'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'genre', 'Contemporary Jewish', 'general'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'form', 'Psalm setting', 'general'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'community', 'Jewish', 'general'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'language', 'Hebrew', 'general'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('afa0a3b3-88f0-5df0-a635-2778dcbd0507', 'theme', 'Gratitude', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'genre', 'Contemporary Jewish', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'form', 'Psalm setting', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'community', 'Jewish', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'community', 'Reform', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'language', 'Hebrew', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'occasion', 'Summer camp', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'theme', 'Joy', 'general'),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'culture', 'American', 'music'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'genre', 'Contemporary Jewish', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'form', 'Psalm setting', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'community', 'Jewish', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'community', 'Reform', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'language', 'Hebrew', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'theme', 'Joy', 'general'),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'culture', 'American', 'music'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'genre', 'Contemporary Jewish', 'general'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'form', 'Psalm setting', 'general'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'community', 'Jewish', 'general'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'language', 'Hebrew', 'general'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('82b95877-7a06-54ca-b2d2-b04ed01d8a05', 'theme', 'Joy', 'general'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'genre', 'Contemporary Jewish', 'general'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'form', 'Psalm setting', 'general'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'community', 'Jewish', 'general'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'language', 'Hebrew', 'general'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('bc976aea-30e0-56da-8b74-40f9835fcaf8', 'theme', 'Joy', 'general'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'genre', 'Contemporary Jewish', 'general'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'form', 'Psalm setting', 'general'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'community', 'Jewish', 'general'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'language', 'Hebrew', 'general'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('e8bcd1a3-6d94-5846-8a5c-e43741afd9b9', 'theme', 'Joy', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'genre', 'Contemporary Jewish', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'form', 'Psalm setting', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'community', 'Jewish', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'language', 'Hebrew', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'theme', 'Joy', 'general'),
    ('afbe97be-01dd-50c3-85af-19fecfddcfbb', 'culture', 'American', 'music'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'genre', 'Contemporary Jewish', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'form', 'Psalm setting', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'community', 'Jewish', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'community', 'Reform', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'language', 'Hebrew', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'theme', 'Joy', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'theme', 'Nature', 'general'),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'culture', 'American', 'music'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'genre', 'Sacred', 'general'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'form', 'Psalm setting', 'general'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'community', 'Jewish', 'general'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'community', 'Hasidic', 'general'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'language', 'Hebrew', 'general'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('95811683-4555-50f9-9f1a-1d699c2d6cf5', 'theme', 'Joy', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'genre', 'Contemporary Jewish', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'form', 'Psalm setting', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'community', 'Jewish', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'language', 'English', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'theme', 'Joy', 'general'),
    ('a6f16768-7ce9-57b3-82bd-a3ffaf214992', 'theme', 'Nature', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'genre', 'Contemporary Jewish', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'form', 'Psalm setting', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'community', 'Jewish', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'community', 'Reform', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'language', 'English', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'theme', 'Nature', 'general'),
    ('fa88fe00-a9cf-5b14-af7c-4a36a8b26d21', 'theme', 'Joy', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'genre', 'Contemporary Jewish', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'form', 'Psalm setting', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'community', 'Jewish', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'language', 'Hebrew', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'theme', 'Joy', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'theme', 'Nature', 'general'),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'culture', 'Israeli', 'music'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'genre', 'Contemporary Jewish', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'form', 'Psalm setting', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'community', 'Jewish', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'community', 'Reform', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'language', 'Hebrew', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'theme', 'Hope', 'general'),
    ('496bbbf9-0b2a-5a1b-bad5-cc3a86fad694', 'culture', 'American', 'music'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'genre', 'Contemporary Jewish', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'form', 'Psalm setting', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'community', 'Jewish', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'community', 'Reform', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'language', 'Hebrew', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'occasion', 'Summer camp', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'theme', 'Hope', 'general'),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'culture', 'American', 'music'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'genre', 'Contemporary Jewish', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'form', 'Psalm setting', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'community', 'Jewish', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'community', 'Reform', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'language', 'Hebrew', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'theme', 'Hope', 'general'),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'culture', 'American', 'music'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'genre', 'Sacred', 'general'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'form', 'Psalm setting', 'general'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'community', 'Jewish', 'general'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'community', 'Hasidic', 'general'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'language', 'Hebrew', 'general'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4abee72c-2ce4-5596-883a-665e3a0a1592', 'theme', 'Hope', 'general'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'genre', 'Contemporary Jewish', 'general'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'form', 'Psalm setting', 'general'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'community', 'Jewish', 'general'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'language', 'Hebrew', 'general'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('599c2ad3-5062-5301-9039-1e2ccd7c2e0f', 'theme', 'Joy', 'general'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'genre', 'Contemporary Jewish', 'general'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'form', 'Psalm setting', 'general'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'community', 'Jewish', 'general'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'language', 'Hebrew', 'general'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('db6324d9-7c32-5f84-8cbd-62d6bd811f85', 'theme', 'Joy', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'genre', 'Contemporary Jewish', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'form', 'Psalm setting', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'community', 'Jewish', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'community', 'Reform', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'language', 'Hebrew', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'theme', 'Joy', 'general'),
    ('cd0c7f50-aa54-5235-9c76-c95fb2f21732', 'culture', 'American', 'music'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'genre', 'Contemporary Jewish', 'general'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'form', 'Psalm setting', 'general'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'community', 'Jewish', 'general'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'language', 'Hebrew', 'general'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'theme', 'Joy', 'general'),
    ('f69e4e82-ff86-58d0-9ab5-be41c07b994b', 'theme', 'Nature', 'general'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'genre', 'Contemporary Jewish', 'general'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'form', 'Psalm setting', 'general'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'community', 'Jewish', 'general'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'language', 'Hebrew', 'general'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('36e4b138-19a3-5b26-99c7-e4dabed99702', 'theme', 'Joy', 'general'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'genre', 'Contemporary Jewish', 'general'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'form', 'Psalm setting', 'general'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'community', 'Jewish', 'general'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'language', 'Hebrew', 'general'),
    ('47d13430-5305-5655-a6e2-7a8228b14500', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'genre', 'Contemporary Jewish', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'form', 'Psalm setting', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'community', 'Jewish', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'community', 'Reform', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'language', 'Hebrew', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('be8bbea3-a52d-5835-b77a-aa79a397e174', 'culture', 'American', 'music'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'genre', 'Contemporary Jewish', 'general'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'form', 'Psalm setting', 'general'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'community', 'Jewish', 'general'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'community', 'Hasidic', 'general'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'language', 'Hebrew', 'general'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'culture', 'American', 'music'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'genre', 'Contemporary Jewish', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'form', 'Psalm setting', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'community', 'Jewish', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'community', 'Reform', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'language', 'Hebrew', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'occasion', 'Summer camp', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'theme', 'Peace', 'general'),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'culture', 'American', 'music'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'genre', 'Contemporary Jewish', 'general'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'form', 'Psalm setting', 'general'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'community', 'Jewish', 'general'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'language', 'Hebrew', 'general'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'theme', 'Peace', 'general'),
    ('f84432c7-b6a4-59a1-9ca3-2ce7894b1737', 'culture', 'Israeli', 'music'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'genre', 'Contemporary Jewish', 'general'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'form', 'Piyyut', 'general'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'community', 'Jewish', 'general'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'community', 'Reform', 'general'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'language', 'Hebrew', 'general'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'culture', 'American', 'music'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'genre', 'Contemporary Jewish', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'form', 'Piyyut', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'community', 'Jewish', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'community', 'Sephardi', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'community', 'Reform', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'language', 'Hebrew', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'community', 'Moroccan', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'genre', 'Contemporary Jewish', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'form', 'Piyyut', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'community', 'Jewish', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'community', 'Reform', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'language', 'Hebrew', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'occasion', 'Summer camp', 'general'),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'culture', 'American', 'music'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'genre', 'Cantorial', 'general'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'form', 'Piyyut', 'general'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'community', 'Jewish', 'general'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'community', 'Reform', 'general'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'language', 'Hebrew', 'general'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('862e4cf7-0418-5a74-9287-43a4ee07f22c', 'culture', 'American', 'music'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'genre', 'Contemporary Jewish', 'general'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'form', 'Piyyut', 'general'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'community', 'Jewish', 'general'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'community', 'Reform', 'general'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'language', 'Hebrew', 'general'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('299bd07a-33b2-5a5a-a587-95ec90202b3b', 'culture', 'Israeli', 'music'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'genre', 'Contemporary Jewish', 'general'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'form', 'Piyyut', 'general'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'community', 'Jewish', 'general'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'community', 'Hasidic', 'general'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'language', 'Hebrew', 'general'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ec9089da-c58a-557f-9641-849469ee362e', 'culture', 'Israeli', 'music'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'genre', 'Contemporary Jewish', 'general'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'form', 'Piyyut', 'general'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'community', 'Jewish', 'general'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'community', 'Reform', 'general'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'language', 'Hebrew', 'general'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4ebb697e-920c-5a09-a306-3cebe2f9d8d1', 'culture', 'American', 'music'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'genre', 'Contemporary Jewish', 'general'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'form', 'Piyyut', 'general'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'community', 'Jewish', 'general'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'community', 'Reform', 'general'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'language', 'Hebrew', 'general'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba', 'culture', 'American', 'music'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'genre', 'Contemporary Jewish', 'general'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'form', 'Piyyut', 'general'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'community', 'Jewish', 'general'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'language', 'Hebrew', 'general'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7144965d-bf89-54dd-9011-47c1f79f5c26', 'culture', 'Canadian', 'music'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'genre', 'Sacred', 'general'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'form', 'Piyyut', 'general'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'community', 'Jewish', 'general'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'community', 'Hasidic', 'general'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'language', 'Hebrew', 'general'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('14808763-10c3-56fc-a105-7a6edcea6c49', 'culture', 'Polish', 'music'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'genre', 'Sacred', 'general'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'form', 'Piyyut', 'general'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'community', 'Jewish', 'general'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'language', 'Hebrew', 'general'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('873dce21-5a13-5303-954c-f9df99ad96f2', 'culture', 'East African', 'music'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'genre', 'Sacred', 'general'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'form', 'Piyyut', 'general'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'community', 'Jewish', 'general'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'community', 'Ashkenazi', 'general'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'language', 'Hebrew', 'general'),
    ('d2d567b9-a17e-5b0c-81fa-45d3a54fd65c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'genre', 'Sacred', 'general'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'form', 'Piyyut', 'general'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'community', 'Jewish', 'general'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'community', 'Hasidic', 'general'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'language', 'Hebrew', 'general'),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'genre', 'Sacred', 'general'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'form', 'Piyyut', 'general'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'community', 'Jewish', 'general'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'community', 'Sephardi', 'general'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'language', 'Hebrew', 'general'),
    ('979a0c85-5394-5de4-8f44-6dc6df273739', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'genre', 'Contemporary Jewish', 'general'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'form', 'Piyyut', 'general'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'community', 'Jewish', 'general'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'language', 'Hebrew', 'general'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('579d4231-6726-5088-a15b-c665aa93560e', 'culture', 'American', 'music'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'genre', 'Contemporary Jewish', 'general'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'form', 'Piyyut', 'general'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'community', 'Jewish', 'general'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'language', 'Hebrew', 'general'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('fd81b731-2956-59be-a21f-04f2eacdec01', 'culture', 'American', 'music'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'genre', 'Folk', 'general'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'form', 'Piyyut', 'general'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'community', 'Jewish', 'general'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'language', 'Hebrew', 'general'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('cdeccbfd-19ac-5578-afe5-2b50f5112f4d', 'culture', 'Israeli', 'music'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'genre', 'Contemporary Jewish', 'general'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'form', 'Piyyut', 'general'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'community', 'Jewish', 'general'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'community', 'Reform', 'general'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'language', 'Hebrew', 'general'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c21475c3-f8cd-53b1-83c0-987bb40253b2', 'culture', 'Israeli', 'music'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'genre', 'Contemporary Jewish', 'general'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'form', 'Piyyut', 'general'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'community', 'Jewish', 'general'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'language', 'Hebrew', 'general'),
    ('e68b8da1-9044-5934-9e62-3021925d4fb5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'genre', 'Contemporary Jewish', 'general'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'form', 'Psalm setting', 'general'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'community', 'Jewish', 'general'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'language', 'Hebrew', 'general'),
    ('03e88258-9928-5d66-a221-7768b9e49594', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'genre', 'Contemporary Jewish', 'general'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'form', 'Psalm setting', 'general'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'community', 'Jewish', 'general'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'language', 'Hebrew', 'general'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'culture', 'Israeli', 'music'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'genre', 'Sacred', 'general'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'form', 'Psalm setting', 'general'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'community', 'Jewish', 'general'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'language', 'Hebrew', 'general'),
    ('5fe0be36-11af-5fb3-be7f-48e2577a9577', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'genre', 'Contemporary Jewish', 'general'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'form', 'Psalm setting', 'general'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'community', 'Jewish', 'general'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'language', 'Hebrew', 'general'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('57277a1e-a97d-5990-88f0-190fdc486d56', 'culture', 'American', 'music'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'genre', 'Contemporary Jewish', 'general'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'form', 'Psalm setting', 'general'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'community', 'Jewish', 'general'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'language', 'Hebrew', 'general'),
    ('33fe04f5-940f-5b72-abd4-a5657c8d96e4', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'genre', 'Contemporary Jewish', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'form', 'Psalm setting', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'community', 'Jewish', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'community', 'Reform', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'language', 'Hebrew', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('af820f32-3034-5fba-af2d-70e2e97c725f', 'culture', 'American', 'music'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'genre', 'Contemporary Jewish', 'general'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'form', 'Psalm setting', 'general'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'community', 'Jewish', 'general'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'language', 'Hebrew', 'general'),
    ('2e7f87dd-6a48-50e1-82a2-d2aa14efb708', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'genre', 'Contemporary Jewish', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'form', 'Psalm setting', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'community', 'Jewish', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'community', 'Reform', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'language', 'Hebrew', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'culture', 'American', 'music'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'genre', 'Contemporary Jewish', 'general'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'form', 'Psalm setting', 'general'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'community', 'Jewish', 'general'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'language', 'Hebrew', 'general'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('dccc4c40-b9f4-5e7d-a160-459a948694cb', 'culture', 'American', 'music'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'genre', 'Cantorial', 'general'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'form', 'Psalm setting', 'general'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'community', 'Jewish', 'general'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'language', 'Hebrew', 'general'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('bbb25f58-0bc0-5170-b83d-9618025a6028', 'culture', 'American', 'music'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'genre', 'Cantorial', 'general'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'form', 'Psalm setting', 'general'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'community', 'Jewish', 'general'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'language', 'Hebrew', 'general'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6', 'culture', 'German', 'music'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'genre', 'Folk', 'general'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'form', 'Psalm setting', 'general'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'community', 'Jewish', 'general'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'language', 'Hebrew', 'general'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('11923ed1-d11d-5da8-86bd-22e20846add7', 'culture', 'Israeli', 'music'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'genre', 'Contemporary Jewish', 'general'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'form', 'Psalm setting', 'general'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'community', 'Jewish', 'general'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'language', 'Hebrew', 'general'),
    ('72610797-ead6-5dcc-b3c5-73cc7bfd528c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'genre', 'Contemporary Jewish', 'general'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'form', 'Psalm setting', 'general'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'community', 'Jewish', 'general'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'language', 'Hebrew', 'general'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('56cf902b-ed70-5311-bb90-cccb4a680392', 'culture', 'Israeli', 'music'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'genre', 'Contemporary Jewish', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'form', 'Zemer', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'community', 'Jewish', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'language', 'Hebrew', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'theme', 'Peace', 'general'),
    ('232d1921-6af8-4f7b-88f1-165cd5cd336c', 'culture', 'American', 'music'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'genre', 'Contemporary Jewish', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'form', 'Zemer', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'community', 'Jewish', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'community', 'Reform', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'language', 'Hebrew', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'theme', 'Peace', 'general'),
    ('7f97c057-2d77-5d63-88d9-a7bf33072b3d', 'culture', 'American', 'music'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'genre', 'Cantorial', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'form', 'Zemer', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'community', 'Jewish', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'community', 'Ashkenazi', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'language', 'Hebrew', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'theme', 'Peace', 'general'),
    ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b', 'culture', 'American', 'music'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'genre', 'Contemporary Jewish', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'form', 'Zemer', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'community', 'Jewish', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'language', 'Hebrew', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'theme', 'Peace', 'general'),
    ('7c9c3269-41a4-5843-92fe-998d91566862', 'culture', 'Israeli', 'music'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'genre', 'Contemporary Jewish', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'form', 'Zemer', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'community', 'Jewish', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'language', 'Hebrew', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'theme', 'Peace', 'general'),
    ('5c966311-2f20-5386-9dbb-954f2522e5e1', 'culture', 'American', 'music'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'genre', 'Sacred', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'form', 'Zemer', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'community', 'Jewish', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'community', 'Hasidic', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'language', 'Hebrew', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4bb81b57-98b1-5542-ad82-2bb7871b14e1', 'theme', 'Peace', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'genre', 'Contemporary Jewish', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'form', 'Zemer', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'community', 'Jewish', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'language', 'Hebrew', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'occasion', 'Shabbat table (zemirot)', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'theme', 'Peace', 'general'),
    ('2f897a40-38cb-5b3d-a289-8812d092f468', 'culture', 'American', 'music'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'genre', 'Contemporary Jewish', 'general'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'form', 'Liturgical setting', 'general'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'community', 'Jewish', 'general'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'language', 'Hebrew', 'general'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'language', 'Aramaic', 'general'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('47a1371f-0cbb-5290-b024-b6b5b808dc03', 'culture', 'American', 'music'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'genre', 'Contemporary Jewish', 'general'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'form', 'Liturgical setting', 'general'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'community', 'Jewish', 'general'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'language', 'Hebrew', 'general'),
    ('ddb2d194-94fe-5a5d-8380-548fba3132ff', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'genre', 'Contemporary Jewish', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'community', 'Jewish', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'community', 'Reform', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'language', 'Hebrew', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'theme', 'Spirituality', 'general'),
    ('982a3903-52ab-5f1f-b064-cc5db0ce894e', 'culture', 'American', 'music'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'genre', 'Contemporary Jewish', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'form', 'Liturgical setting', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'community', 'Jewish', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'community', 'Reform', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'language', 'Hebrew', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'occasion', 'Worship service', 'general'),
    ('fb952b28-f680-5e12-8625-73200f068942', 'culture', 'American', 'music'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'genre', 'Contemporary Jewish', 'general'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'form', 'Liturgical setting', 'general'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'community', 'Jewish', 'general'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'language', 'Hebrew', 'general'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'occasion', 'Worship service', 'general'),
    ('9c871f27-f562-511f-b63d-684e95ff9e97', 'culture', 'American', 'music'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'genre', 'Contemporary Jewish', 'general'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'form', 'Liturgical setting', 'general'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'community', 'Jewish', 'general'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'language', 'Hebrew', 'general'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda', 'occasion', 'Worship service', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'genre', 'Contemporary Jewish', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'form', 'Liturgical setting', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'community', 'Jewish', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'community', 'Reform', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'language', 'Hebrew', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'occasion', 'Worship service', 'general'),
    ('4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b', 'culture', 'American', 'music'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'genre', 'Contemporary Jewish', 'general'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'form', 'Liturgical setting', 'general'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'community', 'Jewish', 'general'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'language', 'Hebrew', 'general'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c4564f28-04da-5ef8-866b-4af36c17c63e', 'occasion', 'Worship service', 'general'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'genre', 'Contemporary Jewish', 'general'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'form', 'Liturgical setting', 'general'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'community', 'Jewish', 'general'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'language', 'Hebrew', 'general'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('9c08017d-c588-528b-8a69-a472d2a53373', 'occasion', 'Worship service', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'genre', 'Contemporary Jewish', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'form', 'Liturgical setting', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'community', 'Jewish', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'language', 'Hebrew', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'occasion', 'Worship service', 'general'),
    ('35655c25-03c7-58ac-83bc-5996ab63336f', 'culture', 'Israeli', 'music'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'genre', 'Contemporary Jewish', 'general'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'form', 'Liturgical setting', 'general'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'community', 'Jewish', 'general'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'language', 'Hebrew', 'general'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'occasion', 'Worship service', 'general'),
    ('95803225-7e0c-5025-906b-2e8e1770f7e3', 'culture', 'American', 'music'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'genre', 'Contemporary Jewish', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'form', 'Liturgical setting', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'community', 'Jewish', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'community', 'Reform', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'language', 'English', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'occasion', 'Worship service', 'general'),
    ('ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4', 'culture', 'American', 'music'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'genre', 'Contemporary Jewish', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'form', 'Liturgical setting', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'community', 'Jewish', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'community', 'Reform', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'language', 'Hebrew', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'occasion', 'Worship service', 'general'),
    ('f6fbf505-a69a-546e-99f1-0d3d5b583fb1', 'culture', 'American', 'music'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'genre', 'Contemporary Jewish', 'general'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'form', 'Liturgical setting', 'general'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'community', 'Jewish', 'general'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'community', 'Reform', 'general'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'language', 'English', 'general'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('0fc80d19-523a-535b-ba02-8ca12d4b3fa5', 'culture', 'American', 'music'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'genre', 'Contemporary Jewish', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'form', 'Liturgical setting', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'community', 'Jewish', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'community', 'Reform', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'language', 'Hebrew', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'occasion', 'Worship service', 'general'),
    ('2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d', 'culture', 'American', 'music'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'genre', 'Contemporary Jewish', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'form', 'Liturgical setting', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'community', 'Jewish', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'community', 'Reform', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'language', 'Hebrew', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'occasion', 'Worship service', 'general'),
    ('2502acbe-a87e-5cbd-91ba-fa571f9de4f5', 'culture', 'American', 'music'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'genre', 'Contemporary Jewish', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'form', 'Liturgical setting', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'community', 'Jewish', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'community', 'Reform', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'language', 'Hebrew', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'occasion', 'Summer camp', 'general'),
    ('345ae559-4517-5d8e-a95e-76c6955bf8a8', 'culture', 'American', 'music'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'genre', 'Cantorial', 'general'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'form', 'Liturgical setting', 'general'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'community', 'Jewish', 'general'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'language', 'Hebrew', 'general'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'occasion', 'Worship service', 'general'),
    ('cd9aa2b9-c528-500a-9966-e99492774a2c', 'culture', 'American', 'music'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'genre', 'Contemporary Jewish', 'general'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'form', 'Liturgical setting', 'general'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'community', 'Jewish', 'general'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'community', 'Reform', 'general'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'language', 'Hebrew', 'general'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('e7ca6762-7e31-5ac8-b0f6-60e94c35dd68', 'occasion', 'Worship service', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'genre', 'Contemporary Jewish', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'form', 'Liturgical setting', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'community', 'Jewish', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'language', 'Hebrew', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'occasion', 'Worship service', 'general'),
    ('aeb855a0-4b98-5e62-9075-1518fca85765', 'culture', 'American', 'music'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'genre', 'Cantorial', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'form', 'Liturgical setting', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'community', 'Jewish', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'community', 'Reform', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'language', 'Hebrew', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'occasion', 'Worship service', 'general'),
    ('074b3d76-0ac8-5621-b388-437e8036d6ba', 'culture', 'American', 'music'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'genre', 'Contemporary Jewish', 'general'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'community', 'Jewish', 'general'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'community', 'Reform', 'general'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'language', 'English', 'general'),
    ('a8791f70-71da-52a0-807c-47489312e713', 'culture', 'American', 'music'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'genre', 'Contemporary Jewish', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'form', 'Psalm setting', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'community', 'Jewish', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'language', 'Hebrew', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'occasion', 'Worship service', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'occasion', 'Summer camp', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'theme', 'Faith', 'general'),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'culture', 'Israeli', 'music'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'genre', 'Contemporary Jewish', 'general'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'form', 'Psalm setting', 'general'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'community', 'Jewish', 'general'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'community', 'Reform', 'general'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'language', 'Hebrew', 'general'),
    ('00c9294f-6398-5c1f-b0ea-f3ebae3ee024', 'occasion', 'Worship service', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'genre', 'Contemporary Jewish', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'form', 'Psalm setting', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'community', 'Jewish', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'community', 'Reform', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'language', 'Hebrew', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'occasion', 'Worship service', 'general'),
    ('72557160-c862-5762-9353-7c1016464130', 'culture', 'American', 'music'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'genre', 'Cantorial', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'form', 'Psalm setting', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'community', 'Jewish', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'community', 'Ashkenazi', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'language', 'Hebrew', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'occasion', 'Worship service', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'theme', 'Faith', 'general'),
    ('dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee', 'culture', 'Austrian', 'music'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'genre', 'Contemporary Jewish', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'form', 'Psalm setting', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'community', 'Jewish', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'community', 'Reform', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'language', 'Hebrew', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'occasion', 'Worship service', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'occasion', 'Summer camp', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'theme', 'Faith', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'theme', 'Love', 'general'),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'culture', 'American', 'music'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'genre', 'Contemporary Jewish', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'form', 'Psalm setting', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'community', 'Jewish', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'community', 'Reform', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'language', 'Hebrew', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'occasion', 'Worship service', 'general'),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'culture', 'American', 'music'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'genre', 'Contemporary Jewish', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'form', 'Psalm setting', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'community', 'Jewish', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'community', 'Reform', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'language', 'Hebrew', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'occasion', 'Worship service', 'general'),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'culture', 'American', 'music'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'genre', 'Sacred', 'general'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'form', 'Liturgical setting', 'general'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'community', 'Jewish', 'general'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'language', 'Hebrew', 'general'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7abf66cc-93f6-5424-9c68-72847df785f7', 'occasion', 'Worship service', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'genre', 'Contemporary Jewish', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'form', 'Psalm setting', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'community', 'Jewish', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'community', 'Reform', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'language', 'Hebrew', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'occasion', 'Worship service', 'general'),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'culture', 'American', 'music'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'genre', 'Contemporary Jewish', 'general'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'form', 'Psalm setting', 'general'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'community', 'Jewish', 'general'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'community', 'Reform', 'general'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'language', 'Hebrew', 'general'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'occasion', 'Worship service', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'genre', 'Cantorial', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'form', 'Psalm setting', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'community', 'Jewish', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'community', 'Reform', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'language', 'Hebrew', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'occasion', 'Worship service', 'general'),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'culture', 'American', 'music'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'genre', 'Contemporary Jewish', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'form', 'Psalm setting', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'community', 'Jewish', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'community', 'Reform', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'language', 'Hebrew', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'occasion', 'Worship service', 'general'),
    ('7e53485e-0790-5b05-9598-cffacebb25c3', 'culture', 'American', 'music'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'genre', 'Contemporary Jewish', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'form', 'Psalm setting', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'community', 'Jewish', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'community', 'Reform', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'language', 'Hebrew', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'occasion', 'Worship service', 'general'),
    ('2664af75-ca1e-5b85-b1b5-6306d3311241', 'culture', 'American', 'music'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'genre', 'Contemporary Jewish', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'form', 'Psalm setting', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'community', 'Jewish', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'community', 'Reform', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'language', 'Hebrew', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'occasion', 'Worship service', 'general'),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'culture', 'American', 'music'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'genre', 'Contemporary Jewish', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'form', 'Psalm setting', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'community', 'Jewish', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'community', 'Reform', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'language', 'Hebrew', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'occasion', 'Worship service', 'general'),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'culture', 'American', 'music'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'genre', 'Contemporary Jewish', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'form', 'Psalm setting', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'community', 'Jewish', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'community', 'Reform', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'language', 'Hebrew', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'occasion', 'Worship service', 'general'),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'culture', 'American', 'music'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'genre', 'Contemporary Jewish', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'form', 'Psalm setting', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'community', 'Jewish', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'community', 'Reform', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'language', 'Hebrew', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'occasion', 'Worship service', 'general'),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'culture', 'American', 'music'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'genre', 'Contemporary Jewish', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'form', 'Psalm setting', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'community', 'Jewish', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'community', 'Reform', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'language', 'Hebrew', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'occasion', 'Worship service', 'general'),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'culture', 'American', 'music'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'genre', 'Contemporary Jewish', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'form', 'Psalm setting', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'community', 'Jewish', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'community', 'Reform', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'language', 'Hebrew', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'occasion', 'Worship service', 'general'),
    ('5574b88a-c551-5e20-9426-f4afd20eeeec', 'culture', 'American', 'music'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'genre', 'Contemporary Jewish', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'form', 'Psalm setting', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'community', 'Jewish', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'community', 'Reform', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'language', 'Hebrew', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'occasion', 'Worship service', 'general'),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'culture', 'American', 'music'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'genre', 'Contemporary Jewish', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'form', 'Psalm setting', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'community', 'Jewish', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'community', 'Reform', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'language', 'Hebrew', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'occasion', 'Worship service', 'general'),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'culture', 'American', 'music'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'genre', 'Contemporary Jewish', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'form', 'Psalm setting', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'community', 'Jewish', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'community', 'Reform', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'language', 'Hebrew', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'occasion', 'Worship service', 'general'),
    ('36962cac-a284-537e-a9ca-8a51aef47246', 'culture', 'American', 'music'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'genre', 'Contemporary Jewish', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'form', 'Psalm setting', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'community', 'Jewish', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'community', 'Reform', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'language', 'Hebrew', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'occasion', 'Worship service', 'general'),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'culture', 'American', 'music'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'genre', 'Contemporary Jewish', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'form', 'Psalm setting', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'community', 'Jewish', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'community', 'Reform', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'language', 'Hebrew', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'occasion', 'Worship service', 'general'),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'culture', 'American', 'music'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'genre', 'Contemporary Jewish', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'form', 'Psalm setting', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'community', 'Jewish', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'community', 'Reform', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'language', 'Hebrew', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'occasion', 'Worship service', 'general'),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'culture', 'American', 'music'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'genre', 'Contemporary Jewish', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'form', 'Psalm setting', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'community', 'Jewish', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'community', 'Reform', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'language', 'Hebrew', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'occasion', 'Worship service', 'general'),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'culture', 'American', 'music'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'genre', 'Contemporary Jewish', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'form', 'Psalm setting', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'community', 'Jewish', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'community', 'Reform', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'language', 'Hebrew', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'occasion', 'Worship service', 'general'),
    ('28353f75-087e-5261-bfe0-9033d70a557d', 'culture', 'American', 'music'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'genre', 'Sacred', 'general'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'form', 'Psalm setting', 'general'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'community', 'Jewish', 'general'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'language', 'Hebrew', 'general'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4d4a1af7-5762-5919-9a47-35fbe319b2e5', 'occasion', 'Worship service', 'general'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'genre', 'Sacred', 'general'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'form', 'Psalm setting', 'general'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'community', 'Jewish', 'general'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'language', 'Hebrew', 'general'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('101a6d12-034b-5054-aa88-ed2523de8201', 'occasion', 'Worship service', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'genre', 'Contemporary Jewish', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'form', 'Psalm setting', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'community', 'Jewish', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'community', 'Reform', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'language', 'Hebrew', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'occasion', 'Worship service', 'general'),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'culture', 'American', 'music'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'genre', 'Contemporary Jewish', 'general'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'community', 'Jewish', 'general'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'community', 'Reform', 'general'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'language', 'English', 'general'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'occasion', 'Shabbat', 'general'),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'culture', 'American', 'music'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'genre', 'Contemporary Jewish', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'form', 'Liturgical setting', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'community', 'Jewish', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'community', 'Reform', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'language', 'Hebrew', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'language', 'English', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'occasion', 'Worship service', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'theme', 'Love', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'theme', 'Peace', 'general'),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'culture', 'American', 'music'),
    ('7b790363-a590-5392-8321-459449c202e3', 'genre', 'Contemporary Jewish', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'form', 'Liturgical setting', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'community', 'Jewish', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'community', 'Reform', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'language', 'Hebrew', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'occasion', 'Worship service', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'occasion', 'Summer camp', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'theme', 'Peace', 'general'),
    ('7b790363-a590-5392-8321-459449c202e3', 'culture', 'American', 'music'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'genre', 'Contemporary Jewish', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'form', 'Liturgical setting', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'community', 'Jewish', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'community', 'Reform', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'language', 'Hebrew', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'occasion', 'Worship service', 'general'),
    ('f73faf47-9fe5-5319-8a3f-6cb0e5775089', 'culture', 'American', 'music'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'genre', 'Contemporary Jewish', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'form', 'Liturgical setting', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'community', 'Jewish', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'community', 'Reform', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'language', 'Hebrew', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'occasion', 'Worship service', 'general'),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'culture', 'American', 'music'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'genre', 'Contemporary Jewish', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'form', 'Liturgical setting', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'community', 'Jewish', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'community', 'Reform', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'language', 'Hebrew', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'occasion', 'Worship service', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'theme', 'Peace', 'general'),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'culture', 'American', 'music'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'genre', 'Contemporary Jewish', 'general'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'form', 'Liturgical setting', 'general'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'community', 'Jewish', 'general'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'community', 'Reform', 'general'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'language', 'Hebrew', 'general'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'occasion', 'Worship service', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'genre', 'Contemporary Jewish', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'form', 'Liturgical setting', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'community', 'Jewish', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'community', 'Reform', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'language', 'Hebrew', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'occasion', 'Worship service', 'general'),
    ('b3ae5b1a-c7a7-5fe5-aca3-69377bef0551', 'culture', 'American', 'music'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'genre', 'Contemporary Jewish', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'form', 'Liturgical setting', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'community', 'Jewish', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'community', 'Reform', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'language', 'Hebrew', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'occasion', 'Worship service', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'occasion', 'Summer camp', 'general'),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'culture', 'American', 'music'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'genre', 'Contemporary Jewish', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'form', 'Liturgical setting', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'community', 'Jewish', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'community', 'Reform', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'language', 'Hebrew', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'occasion', 'Worship service', 'general'),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'culture', 'American', 'music'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'genre', 'Contemporary Jewish', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'form', 'Liturgical setting', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'community', 'Jewish', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'community', 'Reform', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'language', 'Hebrew', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'occasion', 'Worship service', 'general'),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'culture', 'American', 'music'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'genre', 'Sacred', 'general'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'form', 'Liturgical setting', 'general'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'community', 'Jewish', 'general'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'language', 'Hebrew', 'general'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'occasion', 'Worship service', 'general'),
    ('07ef91cf-c10d-537d-a2bd-b8f1d7d258c5', 'theme', 'Peace', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'genre', 'Contemporary Jewish', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'form', 'Liturgical setting', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'community', 'Jewish', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'community', 'Reform', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'language', 'Hebrew', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'occasion', 'Shabbat', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'theme', 'Peace', 'general'),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'culture', 'American', 'music'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'genre', 'Contemporary Jewish', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'form', 'Liturgical setting', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'community', 'Jewish', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'community', 'Reform', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'language', 'Hebrew', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'occasion', 'Shabbat', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'theme', 'Peace', 'general'),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'culture', 'American', 'music'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'genre', 'Contemporary Jewish', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'form', 'Psalm setting', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'community', 'Jewish', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'community', 'Reform', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'language', 'Hebrew', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'occasion', 'Shabbat', 'general'),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'culture', 'American', 'music'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'genre', 'Contemporary Jewish', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'form', 'Psalm setting', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'community', 'Jewish', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'community', 'Reform', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'language', 'Hebrew', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'occasion', 'Shabbat', 'general'),
    ('0b640561-bc21-50ba-ab8f-cabd401ffa5a', 'culture', 'American', 'music'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'genre', 'Contemporary Jewish', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'form', 'Psalm setting', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'community', 'Jewish', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'community', 'Reform', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'language', 'Hebrew', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'occasion', 'Shabbat', 'general'),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'culture', 'American', 'music'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'genre', 'Contemporary Jewish', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'form', 'Psalm setting', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'community', 'Jewish', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'community', 'Reform', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'language', 'Hebrew', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'occasion', 'Shabbat', 'general'),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'culture', 'American', 'music'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'genre', 'Contemporary Jewish', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'form', 'Psalm setting', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'community', 'Jewish', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'community', 'Reform', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'language', 'Hebrew', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'occasion', 'Shabbat', 'general'),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'culture', 'American', 'music'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'genre', 'Contemporary Jewish', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'form', 'Psalm setting', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'community', 'Jewish', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'community', 'Reform', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'language', 'Hebrew', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'occasion', 'Shabbat', 'general'),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'culture', 'American', 'music'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'genre', 'Contemporary Jewish', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'form', 'Psalm setting', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'community', 'Jewish', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'community', 'Reform', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'language', 'Hebrew', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'occasion', 'Shabbat', 'general'),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'culture', 'American', 'music'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'genre', 'Contemporary Jewish', 'general'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'form', 'Liturgical setting', 'general'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'community', 'Jewish', 'general'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'language', 'Hebrew', 'general'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'occasion', 'Shabbat', 'general'),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'theme', 'Joy', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'genre', 'Contemporary Jewish', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'form', 'Liturgical setting', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'community', 'Jewish', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'community', 'Reform', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'language', 'Hebrew', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'occasion', 'Shabbat', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'theme', 'Joy', 'general'),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'culture', 'American', 'music'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'genre', 'Contemporary Jewish', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'form', 'Liturgical setting', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'community', 'Jewish', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'community', 'Reform', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'language', 'Hebrew', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'occasion', 'Shabbat', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'theme', 'Joy', 'general'),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'culture', 'American', 'music'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'genre', 'Sacred', 'general'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'form', 'Liturgical setting', 'general'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'community', 'Jewish', 'general'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'language', 'Hebrew', 'general'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'occasion', 'Shabbat', 'general'),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'theme', 'Joy', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'genre', 'Contemporary Jewish', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'form', 'Psalm setting', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'community', 'Jewish', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'community', 'Reform', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'language', 'Hebrew', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'occasion', 'Worship service', 'general'),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'culture', 'American', 'music'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'genre', 'Contemporary Jewish', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'form', 'Psalm setting', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'community', 'Jewish', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'community', 'Reform', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'language', 'Hebrew', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'occasion', 'Worship service', 'general'),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'culture', 'American', 'music'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'genre', 'Contemporary Jewish', 'general'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'form', 'Psalm setting', 'general'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'community', 'Jewish', 'general'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'community', 'Reform', 'general'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'language', 'Hebrew', 'general'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'occasion', 'Worship service', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'genre', 'Contemporary Jewish', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'form', 'Psalm setting', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'community', 'Jewish', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'community', 'Reform', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'language', 'Hebrew', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'occasion', 'Worship service', 'general'),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'culture', 'American', 'music'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'genre', 'Contemporary Jewish', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'form', 'Psalm setting', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'community', 'Jewish', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'community', 'Reform', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'language', 'Hebrew', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'occasion', 'Worship service', 'general'),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'culture', 'American', 'music'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'genre', 'Contemporary Jewish', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'form', 'Psalm setting', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'community', 'Jewish', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'community', 'Reform', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'language', 'Hebrew', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'occasion', 'Worship service', 'general'),
    ('612cb15c-cb52-5dd5-82eb-52ef1e37c4fe', 'culture', 'American', 'music'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'genre', 'Contemporary Jewish', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'form', 'Psalm setting', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'community', 'Jewish', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'community', 'Reform', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'language', 'Hebrew', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'occasion', 'Worship service', 'general'),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'culture', 'American', 'music'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'genre', 'Sacred', 'general'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'form', 'Psalm setting', 'general'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'community', 'Jewish', 'general'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'language', 'Hebrew', 'general'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'occasion', 'Worship service', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'genre', 'Cantorial', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'form', 'Liturgical setting', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'community', 'Jewish', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'community', 'Reform', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'language', 'Hebrew', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'occasion', 'Worship service', 'general'),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'culture', 'American', 'music'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'genre', 'Sacred', 'general'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'form', 'Liturgical setting', 'general'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'community', 'Jewish', 'general'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'language', 'Hebrew', 'general'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('59e68eac-3de0-55c1-9a4a-41f7fbc32b2f', 'occasion', 'Worship service', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'genre', 'Contemporary Jewish', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'form', 'Liturgical setting', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'community', 'Jewish', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'community', 'Reform', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'language', 'Hebrew', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'occasion', 'Worship service', 'general'),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'culture', 'American', 'music'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'genre', 'Contemporary Jewish', 'general'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'form', 'Piyyut', 'general'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'community', 'Jewish', 'general'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'language', 'Hebrew', 'general'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('7d5be90f-cc24-5b99-8e64-04f15d994bb8', 'theme', 'Spirituality', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'genre', 'Contemporary Jewish', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'form', 'Piyyut', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'community', 'Jewish', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'community', 'Reform', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'language', 'Hebrew', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'theme', 'Spirituality', 'general'),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'culture', 'American', 'music'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'genre', 'Contemporary Jewish', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'form', 'Liturgical setting', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'community', 'Jewish', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'community', 'Reform', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'language', 'Hebrew', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'occasion', 'Worship service', 'general'),
    ('e759c729-f08a-5509-aa6d-5f840bb5baa9', 'culture', 'American', 'music'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'genre', 'Contemporary Jewish', 'general'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'form', 'Liturgical setting', 'general'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'community', 'Jewish', 'general'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'language', 'Hebrew', 'general'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'occasion', 'Worship service', 'general'),
    ('666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f', 'theme', 'Gratitude', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'genre', 'Contemporary Jewish', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'form', 'Liturgical setting', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'community', 'Jewish', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'community', 'Reform', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'language', 'Hebrew', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'occasion', 'Worship service', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'theme', 'Gratitude', 'general'),
    ('93da221c-9f12-594d-a4ed-24be98b319b3', 'culture', 'American', 'music'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'genre', 'Contemporary Jewish', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'form', 'Liturgical setting', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'community', 'Jewish', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'community', 'Reform', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'language', 'Hebrew', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'occasion', 'Worship service', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'theme', 'Gratitude', 'general'),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'culture', 'American', 'music'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'genre', 'Contemporary Jewish', 'general'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'form', 'Liturgical setting', 'general'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'community', 'Jewish', 'general'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'language', 'Hebrew', 'general'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'occasion', 'Worship service', 'general'),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'theme', 'Gratitude', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'genre', 'Contemporary Jewish', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'form', 'Liturgical setting', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'community', 'Jewish', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'community', 'Reform', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'language', 'Hebrew', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'occasion', 'Worship service', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'theme', 'Gratitude', 'general'),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'culture', 'American', 'music'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'genre', 'Contemporary Jewish', 'general'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'community', 'Jewish', 'general'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'language', 'English', 'general'),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'genre', 'Contemporary Jewish', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'form', 'Liturgical setting', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'community', 'Jewish', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'community', 'Reform', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'language', 'Hebrew', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'occasion', 'Worship service', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'theme', 'Peace', 'general'),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'culture', 'American', 'music'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'genre', 'Contemporary Jewish', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'form', 'Liturgical setting', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'community', 'Jewish', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'community', 'Reform', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'language', 'Hebrew', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'occasion', 'Summer camp', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'theme', 'Peace', 'general'),
    ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c', 'culture', 'American', 'music'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'genre', 'Contemporary Jewish', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'form', 'Liturgical setting', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'community', 'Jewish', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'language', 'Hebrew', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'occasion', 'Worship service', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'theme', 'Peace', 'general'),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'culture', 'American', 'music'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'genre', 'Contemporary Jewish', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'form', 'Psalm setting', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'form', 'Round / Canon', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'community', 'Jewish', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'language', 'Hebrew', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'theme', 'Peace', 'general'),
    ('ba03e168-354d-5f68-82ee-927018788059', 'culture', 'American', 'music'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'genre', 'Sacred', 'general'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'form', 'Psalm setting', 'general'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'community', 'Jewish', 'general'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'language', 'Hebrew', 'general'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('529ba077-bded-5a2d-b1bb-e4be6a118a1d', 'theme', 'Peace', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'genre', 'Contemporary Jewish', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'form', 'Psalm setting', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'community', 'Jewish', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'language', 'English', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'language', 'Hebrew', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'theme', 'Peace', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'genre', 'Contemporary Jewish', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'form', 'Liturgical setting', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'community', 'Jewish', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'community', 'Reform', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'language', 'Hebrew', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'occasion', 'Worship service', 'general'),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'culture', 'Israeli', 'music'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'genre', 'Contemporary Jewish', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'form', 'Psalm setting', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'community', 'Jewish', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'community', 'Reform', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'language', 'Hebrew', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'occasion', 'Worship service', 'general'),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'culture', 'American', 'music'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'genre', 'Contemporary Jewish', 'general'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'form', 'Psalm setting', 'general'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'community', 'Jewish', 'general'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'language', 'Hebrew', 'general'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'occasion', 'Worship service', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'genre', 'Contemporary Jewish', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'form', 'Psalm setting', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'community', 'Jewish', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'community', 'Reform', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'language', 'Hebrew', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'occasion', 'Worship service', 'general'),
    ('53a54ee1-9a80-5232-aebb-13375257e61f', 'culture', 'American', 'music'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'genre', 'Contemporary Jewish', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'form', 'Psalm setting', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'community', 'Jewish', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'community', 'Reform', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'language', 'Hebrew', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'occasion', 'Worship service', 'general'),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'culture', 'American', 'music'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'genre', 'Contemporary Jewish', 'general'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'form', 'Psalm setting', 'general'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'form', 'Liturgical setting', 'general'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'community', 'Jewish', 'general'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'language', 'Hebrew', 'general'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'occasion', 'Worship service', 'general'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'genre', 'Contemporary Jewish', 'general'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'form', 'Psalm setting', 'general'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'community', 'Jewish', 'general'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'language', 'Hebrew', 'general'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('6f8218fe-6ab3-5b01-91a7-944a88bc5a6a', 'occasion', 'Worship service', 'general'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'genre', 'Sacred', 'general'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'form', 'Psalm setting', 'general'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'community', 'Jewish', 'general'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'language', 'Hebrew', 'general'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c7b705da-5f96-52d0-934b-f08fe03f863e', 'occasion', 'Worship service', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'genre', 'Contemporary Jewish', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'form', 'Psalm setting', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'community', 'Jewish', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'community', 'Reform', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'language', 'English', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'occasion', 'Worship service', 'general'),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', 'culture', 'American', 'music'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'genre', 'Contemporary Jewish', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'form', 'Psalm setting', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'community', 'Jewish', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'community', 'Reform', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'language', 'English', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'occasion', 'Worship service', 'general'),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'culture', 'American', 'music'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'genre', 'Contemporary Jewish', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'form', 'Liturgical setting', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'community', 'Jewish', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'community', 'Reform', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'language', 'Hebrew', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'occasion', 'Worship service', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'theme', 'Peace', 'general'),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'culture', 'American', 'music'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'genre', 'Contemporary Jewish', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'form', 'Liturgical setting', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'community', 'Jewish', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'community', 'Reform', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'language', 'Hebrew', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'occasion', 'Worship service', 'general'),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'theme', 'Peace', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'genre', 'Contemporary Jewish', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'form', 'Liturgical setting', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'community', 'Jewish', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'community', 'Reform', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'language', 'Hebrew', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'occasion', 'Worship service', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'theme', 'Peace', 'general'),
    ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5', 'culture', 'American', 'music'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'genre', 'Contemporary Jewish', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'form', 'Liturgical setting', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'community', 'Jewish', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'language', 'Hebrew', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'occasion', 'Worship service', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'occasion', 'Summer camp', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'theme', 'Peace', 'general'),
    ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1', 'culture', 'Israeli', 'music'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'genre', 'Contemporary Jewish', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'form', 'Liturgical setting', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'community', 'Jewish', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'language', 'Hebrew', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'occasion', 'Worship service', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'theme', 'Peace', 'general'),
    ('617310df-6a07-4301-bad4-77a48643475f', 'culture', 'American', 'music'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'genre', 'Contemporary Jewish', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'form', 'Liturgical setting', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'community', 'Jewish', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'community', 'Reform', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'language', 'Hebrew', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'occasion', 'Worship service', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'theme', 'Peace', 'general'),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'culture', 'American', 'music'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'genre', 'Contemporary Jewish', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'form', 'Liturgical setting', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'community', 'Jewish', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'community', 'Reform', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'language', 'Hebrew', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'occasion', 'Worship service', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'theme', 'Peace', 'general'),
    ('679a5c40-0db7-42e6-8dab-35ac376dca2a', 'culture', 'American', 'music'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'genre', 'Contemporary Jewish', 'general'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'form', 'Liturgical setting', 'general'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'community', 'Jewish', 'general'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'language', 'Hebrew', 'general'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'occasion', 'Worship service', 'general'),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'theme', 'Peace', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'genre', 'Contemporary Jewish', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'form', 'Liturgical setting', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'community', 'Jewish', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'language', 'Hebrew', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'occasion', 'Worship service', 'general'),
    ('9b2b2e2d-0206-5c04-a9e4-a2b23671b95e', 'theme', 'Peace', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'genre', 'Contemporary Jewish', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'form', 'Liturgical setting', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'community', 'Jewish', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'language', 'Hebrew', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'occasion', 'Worship service', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'theme', 'Peace', 'general'),
    ('58ca8ab2-0e89-45b2-8284-53705b329f22', 'culture', 'American', 'music'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'genre', 'Contemporary Jewish', 'general'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'form', 'Liturgical setting', 'general'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'community', 'Jewish', 'general'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'language', 'Hebrew', 'general'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'occasion', 'Worship service', 'general'),
    ('c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323', 'theme', 'Peace', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'genre', 'Contemporary Jewish', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'form', 'Liturgical setting', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'community', 'Jewish', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'community', 'Reform', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'language', 'Hebrew', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'occasion', 'Worship service', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'theme', 'Peace', 'general'),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'culture', 'American', 'music'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'genre', 'Contemporary Jewish', 'general'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'form', 'Liturgical setting', 'general'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'community', 'Jewish', 'general'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'language', 'Hebrew', 'general'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'occasion', 'Worship service', 'general'),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'theme', 'Peace', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'genre', 'Contemporary Jewish', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'form', 'Liturgical setting', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'community', 'Jewish', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'language', 'Hebrew', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'occasion', 'Worship service', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'theme', 'Peace', 'general'),
    ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02', 'culture', 'Israeli', 'music'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'genre', 'Sacred', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'form', 'Liturgical setting', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'community', 'Jewish', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'community', 'Sephardi', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'language', 'Hebrew', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'occasion', 'Worship service', 'general'),
    ('18ff7287-fd40-54c9-9772-5ff633f827dc', 'theme', 'Peace', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'genre', 'Contemporary Jewish', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'form', 'Liturgical setting', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'community', 'Jewish', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'community', 'Reform', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'language', 'Hebrew', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'language', 'English', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'occasion', 'Worship service', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'theme', 'Hope', 'general'),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'culture', 'American', 'music'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'genre', 'Contemporary Jewish', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'form', 'Liturgical setting', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'community', 'Jewish', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'community', 'Reform', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'language', 'Hebrew', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'occasion', 'Worship service', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'theme', 'Hope', 'general'),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'culture', 'American', 'music'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'genre', 'Contemporary Jewish', 'general'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'form', 'Liturgical setting', 'general'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'community', 'Jewish', 'general'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'language', 'Hebrew', 'general'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'occasion', 'Worship service', 'general'),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'theme', 'Hope', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'genre', 'Contemporary Jewish', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'form', 'Liturgical setting', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'community', 'Jewish', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'language', 'Hebrew', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'occasion', 'Worship service', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'theme', 'Hope', 'general'),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'culture', 'American', 'music'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'genre', 'Contemporary Jewish', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'form', 'Psalm setting', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'community', 'Jewish', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'community', 'Reform', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'language', 'Hebrew', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'occasion', 'Worship service', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'theme', 'Hope', 'general'),
    ('6f0f3b77-3753-513e-9cdf-a3318258a676', 'culture', 'American', 'music'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'genre', 'Contemporary Jewish', 'general'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'form', 'Psalm setting', 'general'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'community', 'Jewish', 'general'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'language', 'Hebrew', 'general'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'occasion', 'Worship service', 'general'),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'theme', 'Hope', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'genre', 'Cantorial', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'form', 'Liturgical setting', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'community', 'Jewish', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'community', 'Reform', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'language', 'Hebrew', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'occasion', 'Worship service', 'general'),
    ('5f243ebd-af28-5344-919a-38d3be15626c', 'culture', 'American', 'music'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'genre', 'Contemporary Jewish', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'form', 'Liturgical setting', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'community', 'Jewish', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'community', 'Reform', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'language', 'Hebrew', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'language', 'English', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'occasion', 'Worship service', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'theme', 'Hope', 'general'),
    ('bbba9aea-9d9e-53d8-937f-43cb8d97e2e0', 'culture', 'American', 'music'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'genre', 'Cantorial', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'form', 'Liturgical setting', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'community', 'Jewish', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'community', 'Reform', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'language', 'Hebrew', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'occasion', 'Worship service', 'general'),
    ('3ca6231a-2eeb-5f44-9c44-d5dd35321ed7', 'culture', 'American', 'music'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'genre', 'Cantorial', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'form', 'Liturgical setting', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'community', 'Jewish', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'community', 'Ashkenazi', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'language', 'Hebrew', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'occasion', 'Worship service', 'general'),
    ('cab42aa9-2046-5732-a2f0-83b1cc72e40a', 'culture', 'Austrian', 'music'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'genre', 'Cantorial', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'form', 'Liturgical setting', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'community', 'Jewish', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'community', 'Ashkenazi', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'language', 'Hebrew', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'occasion', 'Worship service', 'general'),
    ('64802e40-cdd3-51af-9c39-134b333359ef', 'culture', 'Austrian', 'music'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'genre', 'Sacred', 'general'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'form', 'Liturgical setting', 'general'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'community', 'Jewish', 'general'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'language', 'Hebrew', 'general'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('a51b6ea0-c41b-5c87-a1ba-e90df16adf83', 'occasion', 'Worship service', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'genre', 'Contemporary Jewish', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'genre', 'Cantorial', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'form', 'Liturgical setting', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'community', 'Jewish', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'language', 'Hebrew', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('b5381b00-4feb-5d1a-94ba-c8d66c263399', 'occasion', 'Worship service', 'general'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'genre', 'Contemporary Jewish', 'general'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'form', 'Piyyut', 'general'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'community', 'Jewish', 'general'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'language', 'Hebrew', 'general'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('9c87e478-25ac-5dff-bce8-e318740a7df6', 'occasion', 'Worship service', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'genre', 'Contemporary Jewish', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'form', 'Piyyut', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'community', 'Jewish', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'language', 'Hebrew', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'occasion', 'Worship service', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'occasion', 'Summer camp', 'general'),
    ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df', 'culture', 'Israeli', 'music'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'genre', 'Sacred', 'general'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'form', 'Piyyut', 'general'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'community', 'Jewish', 'general'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'language', 'Hebrew', 'general'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('0554caba-bb85-588b-9784-52a53a4b2cb1', 'occasion', 'Worship service', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'genre', 'Sacred', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'form', 'Piyyut', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'community', 'Jewish', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'community', 'Sephardi', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'language', 'Hebrew', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8', 'occasion', 'Worship service', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'genre', 'Sacred', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'form', 'Piyyut', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'community', 'Jewish', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'community', 'Mizrahi', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'language', 'Hebrew', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('f13af223-290c-596c-8332-131942e2ae8c', 'occasion', 'Worship service', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'genre', 'Contemporary Jewish', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'form', 'Piyyut', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'community', 'Jewish', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'language', 'Hebrew', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'occasion', 'Friday night (Kabbalat Shabbat)', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'occasion', 'Worship service', 'general'),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'culture', 'American', 'music'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'genre', 'Contemporary Jewish', 'general'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'form', 'Liturgical setting', 'general'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'community', 'Jewish', 'general'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'language', 'Hebrew', 'general'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'occasion', 'Shabbat', 'general'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'occasion', 'Worship service', 'general'),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'culture', 'American', 'music'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'genre', 'Contemporary Jewish', 'general'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'form', 'Liturgical setting', 'general'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'community', 'Jewish', 'general'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'community', 'Reform', 'general'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'language', 'Hebrew', 'general'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'occasion', 'Shabbat', 'general'),
    ('cfec6477-1a62-5582-ab91-0ab5b9a0033a', 'occasion', 'Worship service', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'genre', 'Cantorial', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'form', 'Liturgical setting', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'community', 'Jewish', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'community', 'Ashkenazi', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'language', 'Hebrew', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'occasion', 'Shabbat', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'occasion', 'Worship service', 'general'),
    ('0266621e-2f32-5bba-b25c-ebfb9a7793df', 'culture', 'German', 'music'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'genre', 'Sacred', 'general'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'form', 'Liturgical setting', 'general'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'community', 'Jewish', 'general'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'community', 'Sephardi', 'general'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'language', 'Hebrew', 'general'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'occasion', 'Shabbat', 'general'),
    ('9ff01849-a8cd-5dca-9070-bb4760ba818e', 'occasion', 'Worship service', 'general')
  ) v(song_id, type, name, context)
  join public.tags t on t.type = v.type and t.name = v.name
  on conflict do nothing;

  insert into public.song_recording_artists (song_id, artist_id, year, position, recorded_title)
  select v.song_id::uuid, a.id, v.year, v.position, v.recorded_title from (values
    ('67872403-d04a-5193-9de2-309b1ab96f76', 'Elana Arian', null::int, 0, 'Hinei Mah Tov'::text),
    ('75679d10-7c1c-5be7-98bb-27dd15fa6014', 'Noah Aronson', null::int, 0, 'Hinei Mah Tov / Light up the World'::text),
    ('b41ff8c7-e9dd-5ba1-8485-688af3e43fce', 'Orit Perlman', 2020::int, 0, 'Ma Yafe Hayom'::text),
    ('ea4d6e02-3132-5c2f-ad5c-a1210d273d28', 'Craig Taubman', 2006::int, 0, null::text),
    ('ffd4a731-a2d7-577c-9b2e-4942807090ee', 'Aviva Chernick', null::int, 0, 'Bo''i Kalah'::text),
    ('7d0b9399-0ae5-53d2-8b21-4f4c32c28178', 'Debbie Friedman', 1996::int, 0, null::text),
    ('6b6cc81c-2a83-5173-8e8c-e7214540f6d0', 'Yosef Goldman', null::int, 0, 'Lechu'::text),
    ('4fc9a7fc-b3a4-5089-be68-c28e5b56488e', 'Julie Silver', 1994::int, 0, 'Shir Chadash'::text),
    ('eaa665af-da1c-5eaf-9e47-0593eb0416cc', 'Craig Taubman', 1996::int, 0, 'Shir Chadash'::text),
    ('f9f8ec9a-a331-509d-a749-3c997ef96a19', 'Craig Taubman', 2009::int, 0, 'Yismechu'::text),
    ('006c2fe5-90ad-5d93-86f4-ac851743db86', 'Nava Tehila', null::int, 0, 'Ya''aloz Sadai'::text),
    ('4af7fbae-238e-5586-9398-bae843d88b05', 'Dan Nichols and Eighteen', 2004::int, 0, null::text),
    ('3c2ce664-6944-5c5c-867a-9754d3f7a7fe', 'Rick Recht', 2009::int, 0, null::text),
    ('67e14f48-4e9b-527c-a697-f7e1bdc8f025', 'Michel Twerski', null::int, 0, 'Romimu'::text),
    ('095ce53d-d299-5f2f-9293-7bc4a077c837', 'Kol B''Seder', null::int, 0, null::text),
    ('81e63f48-b61e-566a-b9b5-eb59eb7824d2', 'Elana Arian', 2019::int, 0, 'L''cha Dodi'::text),
    ('41ad5afc-111f-5282-bde8-a76ac8bfd8a6', 'Aaron Bensoussan', 1999::int, 0, 'L''kha dodi'::text),
    ('90a18442-4d0d-526b-83f5-faa78b175c54', 'Debbie Friedman', 1972::int, 0, 'L''cha Dodi'::text),
    ('ef471ae1-0d03-569f-83af-37477a2f87a1', 'Andy Statman', 1998::int, 0, 'Breslever Lecha Dodi'::text),
    ('60804597-f77c-595b-8a1f-6d2d7d3e5725', 'Nava Tehila', 2009::int, 0, 'Mizmor Shir'::text),
    ('b1308c76-e4c2-5178-b274-1ac4126fe6a1', 'Kol B''Seder', 2004::int, 0, null::text),
    ('a8791f70-71da-52a0-807c-47489312e713', 'Jordan Franzel', 2015::int, 0, 'The Bedtime Sh''ma'::text),
    ('20e91723-3d72-5d6c-984b-00de1d56f685', 'Tzvika Pik', 1972::int, 0, null::text),
    ('df7d9e16-7dd0-536e-b0be-32d787984db8', 'Debbie Friedman', 1972::int, 0, 'Sh''ma'::text),
    ('470dea4a-bc6e-511f-9836-aa8466a17368', 'NFTY', 2003::int, 0, null::text),
    ('c62eb559-7cf6-5eb9-9c79-1ddd55b419e6', 'Julie Silver', 1994::int, 0, null::text),
    ('7ccf6ca7-ace9-59c9-b6ea-384d4757ea87', 'Elana Arian', 2019::int, 0, null::text),
    ('06459e76-3bcc-59ee-b61a-910e5fa4ba39', 'Samantha Sheran', 2025::int, 0, 'Mi Chamochah - Diamond'::text),
    ('81ef417a-e930-5a02-938a-1e405088fdd7', 'ACC Cantors Choir', 1993::int, 0, 'Mi Chamocha (Freed)'::text),
    ('e4f9e3d4-94dd-5883-9d79-f7a8779b3c99', 'NFTY', 2003::int, 0, 'Mi Chamocha (Glatzer Shenson)'::text),
    ('2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf', 'Jeff Klepper', 1995::int, 0, null::text),
    ('a82be842-81ac-54bc-95c7-f45559b983ce', 'Charlie Kramer', 2021::int, 0, null::text),
    ('540e66d9-ec43-5f1c-aaa5-eb3c51430dbd', 'Lisa Levine', 2011::int, 0, null::text),
    ('75649f35-24eb-5b31-ab59-6729ad3b3dab', 'Mark Lipson', null::int, 0, null::text),
    ('24b7b9a4-c090-529e-b269-a50d6a1f9832', 'Allan Naplan', 2025::int, 0, null::text),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'Josh Nelson', 2011::int, 0, null::text),
    ('e7a292e4-74b6-5902-812b-e37745b4b1e0', 'Milton Vann', 2016::int, 1, 'Mi Chamocha (Who Is Like You) [Live]'::text),
    ('16f85416-db52-5ccd-bfef-0ba01a66b6ac', 'Shira Ginsburg', 2020::int, 0, 'Freedom (Mi Chamocha)'::text),
    ('81ea8315-ab5a-51ca-a546-dec2c7030f7c', 'Rick Recht', 2001::int, 0, null::text),
    ('94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31', 'Shir Hadash', null::int, 0, 'Mi Khamokha'::text),
    ('f4c78c89-deda-5c70-8591-817046d7e11c', 'Richard Silverman', 2003::int, 0, 'Mi-Chamochah'::text),
    ('b35aeb48-d9aa-5319-907f-a0420500fe49', 'Sol Zim', 1974::int, 0, 'Mi Chomocho'::text),
    ('c01ae3aa-466d-5a54-92d6-f5e72fac6065', 'Peter and Ellen Allard', 2003::int, 0, 'Standing At the Sea'::text),
    ('dfa75f38-6308-5087-b5d7-2b2d16d4cefd', 'Noah Aronson', 2013::int, 0, 'Let There Be Love (Full Arrangement)'::text),
    ('3e7e7e47-18c3-595e-af47-5464ee2060c8', 'Steve Dropkin', 2004::int, 0, 'Hashkiveinu (Steve Dropkin)'::text),
    ('1377bed2-13f2-59a4-b359-c7974205e9d9', 'Debbie Friedman', 2001::int, 0, null::text),
    ('bdd5598b-de8b-52a5-aeac-f26eba3313a4', 'Alan Goodis', 2021::int, 0, 'Hashkiveinu (Goodis Version)'::text),
    ('39a39136-e137-562f-97dd-71f0d2f7d8e5', 'Dan Nichols and E18hteen', 2004::int, 0, null::text),
    ('edaeb173-3ca6-55e2-9e76-f8025f46b8f2', 'Double Chai', 2023::int, 0, null::text),
    ('75c8e4f7-dffa-5563-97ec-e9d383a09e5a', 'Craig Taubman', 1999::int, 0, 'Hashkivenu'::text),
    ('ec87838a-f4f1-558a-bf45-0e14c81cc7fe', 'Stacy Beyer', 2004::int, 0, null::text),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'Jeff Klepper', 1995::int, 0, null::text),
    ('15275a80-b0c6-5515-818a-d5b623a5e89f', 'Kol B''Seder', 2004::int, 1, null::text),
    ('52b627fa-d11f-51d5-a9ef-1bfecc2effef', 'Don Croll', 2025::int, 0, 'V''sham''ru - Bernard'::text),
    ('d76fe757-2d99-58c8-9522-97fc4938fb37', 'Jeff Klepper', 1995::int, 0, null::text),
    ('c8ab04bf-5d86-5778-b641-4ec15e505b72', 'Danny Maseng', 2003::int, 0, 'V''sham''ru'::text),
    ('debbfb00-9dfa-52f7-a929-a3a1310ad507', 'Dan Nichols and E18hteen', 2002::int, 0, null::text),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'Moshe Rothblum', 1992::int, 0, 'V''sham''ru'::text),
    ('1ba3ec72-2a66-523d-8654-4b16811b1e04', 'ACC Cantors Choir', 1993::int, 1, 'V''sham''ru - Rothblum'::text),
    ('24ec8595-4666-58d0-afbe-1a73cb07a624', 'Craig Taubman', 2006::int, 0, null::text),
    ('95d88f7a-5be3-5009-ac3a-f7be0ebf9b75', 'Shlomo Katz', 2011::int, 0, 'Yismechu'::text),
    ('dd061e36-16db-54e8-b698-98b4f9515f52', 'TMP Ensemble', null::int, 0, 'Yism''chu'::text),
    ('3de21502-0cae-5dfa-a218-14c99fea01d2', 'Safam', 2003::int, 0, 'Yism''chu'::text),
    ('a7b4e78c-9d9b-5b39-a03c-823e6657ac7f', 'ACC Cantors Choir', 1993::int, 0, 'Yism''chu (Traditional)'::text),
    ('4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a', 'Peter and Ellen Allard', 2003::int, 0, null::text),
    ('41df4935-e63d-5a3b-aad2-7def410636e6', 'Noah Aronson', 2011::int, 0, null::text),
    ('b373856a-6d33-54f4-abea-ecd1c0362d80', 'Hannah Gundersheim', 2025::int, 0, 'Adonai S''fatai (Ben-Or / Epstein)'::text),
    ('62ba458f-fe07-5cab-a4aa-7c34f47d3595', 'Lucy Greenbaum', 2017::int, 0, null::text),
    ('cd57b130-291b-5abd-8e62-23722c334c8c', 'Charlie Kramer', 2021::int, 0, null::text),
    ('699c1a44-4ac3-5523-8359-e6c59386632b', 'Craig Taubman', 1996::int, 0, null::text),
    ('8841af2e-a461-5bb1-8eeb-69fc35f0ae17', 'ACC Cantors Choir', 1993::int, 0, 'Adonai S''fatai (Traditional)'::text),
    ('772b4dd6-2e42-577b-8e24-1f156ddef3cb', 'ACC Cantors Choir', 1993::int, 0, 'Avot - Katchko'::text),
    ('8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e', 'Beth Schafer', 2025::int, 0, null::text),
    ('94aa60a1-45c4-595e-9cfd-e60cfad960b9', 'Dan Nichols and Eighteen', 2015::int, 0, 'Yah Ana'::text),
    ('4ce4fd97-43a7-50e0-a71f-e4b15a80f79f', 'Jeff Klepper', 1997::int, 0, 'Modim'::text),
    ('328068f8-c4d2-583b-9865-670e3b59cc53', 'Sally Neff', null::int, 0, 'Modim'::text),
    ('8319f921-7a8a-5519-884a-54c6cf37dfea', 'Rosalie Will', null::int, 0, 'Modim Anachnu Lach'::text),
    ('620e317a-106b-56e1-8bc4-049baf07eb99', 'Alan Goodis', null::int, 0, 'Selah'::text),
    ('87dc06ff-e63c-56a8-b0ca-e0f8582939b8', 'Elana Arian', 2025::int, 0, null::text),
    ('ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f', 'Craig Taubman', 1999::int, 0, null::text),
    ('88f55d46-64e5-5591-a62f-98dc740f1e4f', 'Jacob Spike Kraus', null::int, 0, 'Anymore (Lo Yisa Goi)'::text),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Danny Maseng', null::int, 0, null::text),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Pink Martini', 2010::int, 1, 'Elohai, N''tzor'::text),
    ('3ff90df7-f2bf-5544-8501-e814a7a4c457', 'Lisa Levine', null::int, 2, 'Elohai N''tzor (feat. Danny Maseng)'::text),
    ('f7c4b229-d543-5757-838c-35a1c8a5a90b', 'Elana Arian', null::int, 0, null::text),
    ('87b4c153-551d-5077-8a54-c79194c9eb48', 'Michelle Citrin', null::int, 0, null::text),
    ('fa71156f-7694-52bb-9120-f6614da09e00', 'Josh Nelson Project', null::int, 0, null::text),
    ('a55327bb-85bd-58d1-9c66-81065bbc5fb5', 'Faryn Kates Rudnick', null::int, 0, 'Meditation (Yih''yu L''ratzon – Oseh Shalom)'::text),
    ('0247d9d5-d41f-58ab-b047-cbe4013f9470', '72 Camerata of Highland Park Senior High School', null::int, 0, null::text),
    ('9acbea03-871f-522e-847b-5b2f6f39e8b7', 'Benjie Ellen Schiller', null::int, 0, 'May the Words (Schiller)'::text),
    ('fc5b260b-6ae0-5d71-8ec9-014126aa8072', 'Elana Arian', null::int, 0, null::text),
    ('5fe09786-805e-5ac1-ba64-21f93ef0dfd1', 'Steve Dropkin', null::int, 0, null::text),
    ('53611b0d-91d8-5a22-a639-5276315f6598', 'Noam Katz', null::int, 0, null::text),
    ('8ff90feb-46ab-537b-9840-31d09ebab1fa', 'Charlie Kramer', null::int, 0, 'Bring It Down (Oseh Shalom)'::text),
    ('b741b916-6cfc-544f-bc13-041cc815766e', 'Benjie Ellen Schiller', null::int, 0, 'Oseh Shalom – Schiller'::text),
    ('5830c612-b3f7-5daa-b9cf-3bc453e21aa0', 'Judith Silver', null::int, 0, null::text),
    ('3bf23353-feb9-599b-9c26-cf3dcea8e9a6', 'Debbie Friedman', 1989::int, 0, null::text),
    ('2592776d-9f3d-5b3c-aecd-9f41b749ac97', 'Lisa Levine', null::int, 0, 'MiSheberach'::text),
    ('e0163f47-e174-5bba-8f4b-57eec0fad81d', 'Becky Mann', null::int, 0, null::text),
    ('1911ecf2-e682-5644-bc3a-fd8bfe6307c5', 'Craig Taubman', 2002::int, 0, 'Mee Shebayrach'::text),
    ('642a8a6e-ea10-5c6c-a675-6a505a83d984', 'Feliza & Or Zohar', null::int, 0, null::text),
    ('8d7ea5ba-89f9-50d3-a1df-83f7a96782c4', 'Sol Zim', null::int, 0, null::text),
    ('4a577876-2832-5044-8d85-4d0d6257d336', 'Shlomo Carlebach', null::int, 0, 'Ein K''elokeinu'::text)
  ) v(song_id, name, year, position, recorded_title)
  join lateral (select id from public.artists where name = v.name order by created_at limit 1) a on true
  on conflict do nothing;

  insert into public.collections (slug, name, kind, publisher, year, notes)
  select 'x', v.name, 'songbook', v.publisher, v.year, v.notes from (values
    ('Shireinu', 'Transcontinental Music', 2002, 'The Complete Jewish Songbook, edited by Joel N. Eglash: 350 songs from synagogue, camp and Israel.'),
    ('Shireinu Volume II', 'Transcontinental Music', 2025, 'The second volume of the Complete Jewish Songbook series, edited by Joel N. Eglash: 363 songs from camps, youth groups and synagogues.')
  ) v(name, publisher, year, notes)
  where not exists (select 1 from public.collections c where c.name = v.name and c.kind = 'songbook');

  insert into public.collection_entries (collection_id, title_as_printed, song_id)
  select c.id, v.title, v.song_id::uuid from (values
    ('Shireinu', 'Candle Blessing', '6b499a12-82ed-58ef-9874-936cabf58d4b'),
    ('Shireinu Volume II', 'Candle Blessing', '585b718a-5d8c-5cf8-8e32-046960537387'),
    ('Shireinu', 'Kiddush', 'f5d295e5-88d8-5264-93a3-a19b0c581514'),
    ('Shireinu Volume II', 'Candles, Kiddush, Challah, Honey', 'a2b23fb2-fdf7-5a79-9fa1-582f2afe45c8'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '67872403-d04a-5193-9de2-309b1ab96f76'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '75679d10-7c1c-5be7-98bb-27dd15fa6014'),
    ('Shireinu', 'Hineih Mah Tov', '0c0f9265-14e3-58f5-953c-a30e8504355a'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '40a74c63-82af-5449-9434-46e3bff1ebda'),
    ('Shireinu', 'Hineih Mah Tov', '85d38e8f-6855-498d-805f-aae3a43a6c7b'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '48f565df-3e3b-51e0-8693-ba912986d92c'),
    ('Shireinu Volume II', 'Hineih Mah Tov', 'b1940a28-4f9d-5060-ba03-e1583e3e5433'),
    ('Shireinu Volume II', 'Hineih Mah Tov', 'd10c1c57-6e13-52a5-9ed9-b8823feb5c68'),
    ('Shireinu', 'Hineih Mah Tov', '75c9377a-e06c-522a-861b-ead9986913ef'),
    ('Shireinu Volume II', 'Hineih Mah Tov', 'd4073954-e39b-58de-b031-e941702c6507'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '1c968e6c-53f6-5412-9fae-62999f14af9a'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '60688ef6-1df6-5ff9-9514-32726fd2928a'),
    ('Shireinu Volume II', 'Hineih Mah Tov', '43484d4d-5187-579c-a8d8-3c5b237d8018'),
    ('Shireinu', 'Mah Yafeh Hayom', 'b41ff8c7-e9dd-5ba1-8485-688af3e43fce'),
    ('Shireinu Volume II', 'Y''did Nefesh', 'ea4d6e02-3132-5c2f-ad5c-a1210d273d28'),
    ('Shireinu Volume II', 'Y''did Nefesh', '20b45b96-ec2f-5d21-bc9c-e171a35766db'),
    ('Shireinu', 'Y''did Nefesh', 'b08cee1d-006d-499f-8b1b-6319633ca822'),
    ('Shireinu Volume II', 'Bo-i Chalah', 'ffd4a731-a2d7-577c-9b2e-4942807090ee'),
    ('Shireinu', 'Dodi Li', '05014cc7-ef4b-5321-8668-fcb0652ef6a7'),
    ('Shireinu', 'Dodi Li', '7d0b9399-0ae5-53d2-8b21-4f4c32c28178'),
    ('Shireinu', 'Dodi Li', 'f24057ad-0416-5232-b111-be5d7637b106'),
    ('Shireinu', 'Ki Eshm''rah Shabbat', '5cd06fe9-f250-5511-ae23-a0c047bb3529'),
    ('Shireinu Volume II', 'Eileh Chamdah Libi', '5ec84f37-9805-558a-a679-db88e7444e55'),
    ('Shireinu', 'Eileh Chamdah Libi', 'b2a3cd50-8d3a-5bf4-8cdf-8c6896711f14'),
    ('Shireinu Volume II', 'L''chu N''ran''nah', '2a1b863a-8232-516d-bdd5-a7343189cc58'),
    ('Shireinu Volume II', 'L''chu N''ran''nah', '667b9440-65cc-5121-af59-bfbb48d0d4a7'),
    ('Shireinu Volume II', 'L''chu N''ran''nah', '6b6cc81c-2a83-5173-8e8c-e7214540f6d0'),
    ('Shireinu', 'L''chu N''ran''nah', '230870ff-4201-5f2c-a2e3-edafa3e79ee1'),
    ('Shireinu Volume II', 'N''kadmah Fanav', 'afa0a3b3-88f0-5df0-a635-2778dcbd0507'),
    ('Shireinu', 'Shir Chadash', '4fc9a7fc-b3a4-5089-be68-c28e5b56488e'),
    ('Shireinu', 'Shir Chadash', 'eaa665af-da1c-5eaf-9e47-0593eb0416cc'),
    ('Shireinu Volume II', 'Shiru L''Adonai', '82b95877-7a06-54ca-b2d2-b04ed01d8a05'),
    ('Shireinu', 'Shiru L''Adonai', 'bc976aea-30e0-56da-8b74-40f9835fcaf8'),
    ('Shireinu', 'Shiru L''Adonai', 'e8bcd1a3-6d94-5846-8a5c-e43741afd9b9'),
    ('Shireinu', 'Shiru Shir', 'afbe97be-01dd-50c3-85af-19fecfddcfbb'),
    ('Shireinu Volume II', 'Yism''chu HaShamayim', 'f9f8ec9a-a331-509d-a749-3c997ef96a19'),
    ('Shireinu', 'Yism''chu HaShamayim', '95811683-4555-50f9-9f1a-1d699c2d6cf5'),
    ('Shireinu', 'Let the Heavens Be Glad', 'a6f16768-7ce9-57b3-82bd-a3ffaf214992'),
    ('Shireinu', 'Let the Rivers', 'fa88fe00-a9cf-5b14-af7c-4a36a8b26d21'),
    ('Shireinu Volume II', 'Yaaloz Sadai', '006c2fe5-90ad-5d93-86f4-ac851743db86'),
    ('Shireinu', 'Or Zarua', '496bbbf9-0b2a-5a1b-bad5-cc3a86fad694'),
    ('Shireinu Volume II', 'Or Zarua', '4af7fbae-238e-5586-9398-bae843d88b05'),
    ('Shireinu Volume II', 'Or Zarua', '3c2ce664-6944-5c5c-867a-9754d3f7a7fe'),
    ('Shireinu Volume II', 'Or Zarua', '4abee72c-2ce4-5596-883a-665e3a0a1592'),
    ('Shireinu Volume II', 'Hari-u', '599c2ad3-5062-5301-9039-1e2ccd7c2e0f'),
    ('Shireinu', 'Hari-u', 'db6324d9-7c32-5f84-8cbd-62d6bd811f85'),
    ('Shireinu Volume II', 'Zam''ru L''Adonai', 'cd0c7f50-aa54-5235-9c76-c95fb2f21732'),
    ('Shireinu Volume II', 'Zam''ru L''Adoshem', 'f69e4e82-ff86-58d0-9ab5-be41c07b994b'),
    ('Shireinu Volume II', 'Zam''ru L''Adonai', '36e4b138-19a3-5b26-99c7-e4dabed99702'),
    ('Shireinu Volume II', 'Rom''mu', '47d13430-5305-5655-a6e2-7a8228b14500'),
    ('Shireinu', 'Rom''mu', 'be8bbea3-a52d-5835-b77a-aa79a397e174'),
    ('Shireinu Volume II', 'Rom''mu', '67e14f48-4e9b-527c-a697-f7e1bdc8f025'),
    ('Shireinu', 'Adonai Oz', '095ce53d-d299-5f2f-9293-7bc4a077c837'),
    ('Shireinu Volume II', 'Adonai Oz', 'f84432c7-b6a4-59a1-9ca3-2ce7894b1737'),
    ('Shireinu Volume II', 'L''chah Dodi', '81e63f48-b61e-566a-b9b5-eb59eb7824d2'),
    ('Shireinu Volume II', 'L''chah Dodi', '41ad5afc-111f-5282-bde8-a76ac8bfd8a6'),
    ('Shireinu', 'L''chah Dodi', '90a18442-4d0d-526b-83f5-faa78b175c54'),
    ('Shireinu', 'L''chah Dodi', '862e4cf7-0418-5a74-9287-43a4ee07f22c'),
    ('Shireinu', 'L''chah Dodi', '299bd07a-33b2-5a5a-a587-95ec90202b3b'),
    ('Shireinu Volume II', 'L''chah Dodi', 'ec9089da-c58a-557f-9641-849469ee362e'),
    ('Shireinu Volume II', 'L''chah Dodi', '4ebb697e-920c-5a09-a306-3cebe2f9d8d1'),
    ('Shireinu Volume II', 'L''chah Dodi', 'c1bc587f-3b08-5f09-878f-cf2b2dc7a8ba'),
    ('Shireinu', 'L''chah Dodi', '7144965d-bf89-54dd-9011-47c1f79f5c26'),
    ('Shireinu Volume II', 'L''chah Dodi', '14808763-10c3-56fc-a105-7a6edcea6c49'),
    ('Shireinu Volume II', 'L''chah Dodi', '873dce21-5a13-5303-954c-f9df99ad96f2'),
    ('Shireinu Volume II', 'L''chah Dodi', 'd2d567b9-a17e-5b0c-81fa-45d3a54fd65c'),
    ('Shireinu Volume II', 'L''chah Dodi', 'ef471ae1-0d03-569f-83af-37477a2f87a1'),
    ('Shireinu', 'L''chah Dodi', '979a0c85-5394-5de4-8f44-6dc6df273739'),
    ('Shireinu Volume II', 'L''chah Dodi', '579d4231-6726-5088-a15b-c665aa93560e'),
    ('Shireinu Volume II', 'L''chah Dodi', 'fd81b731-2956-59be-a21f-04f2eacdec01'),
    ('Shireinu', 'L''chah Dodi', 'cdeccbfd-19ac-5578-afe5-2b50f5112f4d'),
    ('Shireinu Volume II', 'Bo-i Chalah', 'c21475c3-f8cd-53b1-83c0-987bb40253b2'),
    ('Shireinu', 'Bo-i Chalah', 'e68b8da1-9044-5934-9e62-3021925d4fb5'),
    ('Shireinu Volume II', 'Mizmor Shir', '03e88258-9928-5d66-a221-7768b9e49594'),
    ('Shireinu Volume II', 'Mizmor Shir', '60804597-f77c-595b-8a1f-6d2d7d3e5725'),
    ('Shireinu', 'Mizmor Shir', '5fe0be36-11af-5fb3-be7f-48e2577a9577'),
    ('Shireinu Volume II', 'M''kom Binah', '57277a1e-a97d-5990-88f0-190fdc486d56'),
    ('Shireinu Volume II', 'Tov L''hodot', '33fe04f5-940f-5b72-abd4-a5657c8d96e4'),
    ('Shireinu Volume II', 'Tov L''hodot', 'af820f32-3034-5fba-af2d-70e2e97c725f'),
    ('Shireinu Volume II', 'Tov L''hodot', '2e7f87dd-6a48-50e1-82a2-d2aa14efb708'),
    ('Shireinu', 'Tov L''hodot', 'b1308c76-e4c2-5178-b274-1ac4126fe6a1'),
    ('Shireinu', 'Mah Gadlu', 'dccc4c40-b9f4-5e7d-a160-459a948694cb'),
    ('Shireinu', 'Mah Gadlu', 'bbb25f58-0bc0-5170-b83d-9618025a6028'),
    ('Shireinu', 'Tzadik Katamar', '9f08f0b6-849e-5f67-a3ee-ca5a0fd3d6b6'),
    ('Shireinu', 'Tzadik Katamar', '11923ed1-d11d-5da8-86bd-22e20846add7'),
    ('Shireinu Volume II', 'Adonai Malach', '72610797-ead6-5dcc-b3c5-73cc7bfd528c'),
    ('Shireinu Volume II', 'Mikolot Mayim Rabim', '56cf902b-ed70-5311-bb90-cccb4a680392'),
    ('Shireinu', 'Shalom Aleichem', '232d1921-6af8-4f7b-88f1-165cd5cd336c'),
    ('Shireinu Volume II', 'Shalom Aleichem', '7f97c057-2d77-5d63-88d9-a7bf33072b3d'),
    ('Shireinu', 'Shalom Aleichem', '67a7f24f-ec5c-4152-a7ef-7ac95ba0375b'),
    ('Shireinu Volume II', 'Shalom Aleichem', '7c9c3269-41a4-5843-92fe-998d91566862'),
    ('Shireinu Volume II', 'Shalom Aleichem', '5c966311-2f20-5386-9dbb-954f2522e5e1'),
    ('Shireinu Volume II', 'Shalom Aleichem', '4bb81b57-98b1-5542-ad82-2bb7871b14e1'),
    ('Shireinu Volume II', 'Shalom Aleichem', '2f897a40-38cb-5b3d-a289-8812d092f468'),
    ('Shireinu Volume II', 'L''eila', '47a1371f-0cbb-5290-b024-b6b5b808dc03'),
    ('Shireinu Volume II', 'Lamdeini / Bar''chu', 'ddb2d194-94fe-5a5d-8380-548fba3132ff'),
    ('Shireinu Volume II', 'Lamdeini', '982a3903-52ab-5f1f-b064-cc5db0ce894e'),
    ('Shireinu Volume II', 'Bar''chu', 'fb952b28-f680-5e12-8625-73200f068942'),
    ('Shireinu Volume II', 'Bar''chu', '9c871f27-f562-511f-b63d-684e95ff9e97'),
    ('Shireinu', 'Bar''chu', '0ea7c8c3-4fe5-5a8e-b85c-c12d425c9bda'),
    ('Shireinu', 'Bar''chu', '4ac45a6f-7a71-53d2-85e7-d4d6d9f6105b'),
    ('Shireinu Volume II', 'Bar''chu', 'c4564f28-04da-5ef8-866b-4af36c17c63e'),
    ('Shireinu', 'Bar''chu', '9c08017d-c588-528b-8a69-a472d2a53373'),
    ('Shireinu Volume II', 'Bar''chu / Maariv Aravim', '35655c25-03c7-58ac-83bc-5996ab63336f'),
    ('Shireinu Volume II', 'Bar''chu', '95803225-7e0c-5025-906b-2e8e1770f7e3'),
    ('Shireinu Volume II', 'Come', 'ac86a73e-5c37-5dfc-85a9-4d3bbab09ef4'),
    ('Shireinu Volume II', 'Maariv Aravim', 'f6fbf505-a69a-546e-99f1-0d3d5b583fb1'),
    ('Shireinu Volume II', 'Roll Into Dark', '0fc80d19-523a-535b-ba02-8ca12d4b3fa5'),
    ('Shireinu Volume II', 'Ahavah Rabbah / Ahavat Olam', '2a188f15-66e0-5a0b-a8b1-26bffe2e7d2d'),
    ('Shireinu Volume II', 'Ahavat Olam', '2502acbe-a87e-5cbd-91ba-fa571f9de4f5'),
    ('Shireinu', 'Ahavat Olam', '345ae559-4517-5d8e-a95e-76c6955bf8a8'),
    ('Shireinu Volume II', 'Ahavat Olam', 'cd9aa2b9-c528-500a-9966-e99492774a2c'),
    ('Shireinu Volume II', 'Ahavat Olam', 'e7ca6762-7e31-5ac8-b0f6-60e94c35dd68'),
    ('Shireinu Volume II', 'Ahavat Olam', 'aeb855a0-4b98-5e62-9075-1518fca85765'),
    ('Shireinu', 'Ashreinu / Sh''ma', '074b3d76-0ac8-5621-b388-437e8036d6ba'),
    ('Shireinu', 'Bedtime Sh''ma', 'a8791f70-71da-52a0-807c-47489312e713'),
    ('Shireinu', 'Sh''ma', '20e91723-3d72-5d6c-984b-00de1d56f685'),
    ('Shireinu Volume II', 'Sh''ma', '00c9294f-6398-5c1f-b0ea-f3ebae3ee024'),
    ('Shireinu Volume II', 'Sh''ma', '72557160-c862-5762-9353-7c1016464130'),
    ('Shireinu', 'Sh''ma', 'dbbc3fd5-5d9b-5eb1-99ed-9f3697bc72ee'),
    ('Shireinu', 'Sh''ma / V''ahavta', 'df7d9e16-7dd0-536e-b0be-32d787984db8'),
    ('Shireinu', 'V''ahavta', '470dea4a-bc6e-511f-9836-aa8466a17368'),
    ('Shireinu', 'V''ahavta', 'c62eb559-7cf6-5eb9-9c79-1ddd55b419e6'),
    ('Shireinu', 'Emet', '7abf66cc-93f6-5424-9c68-72847df785f7'),
    ('Shireinu Volume II', 'Mi Chamochah', '7ccf6ca7-ace9-59c9-b6ea-384d4757ea87'),
    ('Shireinu Volume II', 'Mi Chamochah', '06459e76-3bcc-59ee-b61a-910e5fa4ba39'),
    ('Shireinu', 'Mi Chamochah', '81ef417a-e930-5a02-938a-1e405088fdd7'),
    ('Shireinu', 'Mi Chamochah', '7e53485e-0790-5b05-9598-cffacebb25c3'),
    ('Shireinu', 'Mi Chamochah', '2664af75-ca1e-5b85-b1b5-6306d3311241'),
    ('Shireinu', 'Mi Chamochah', 'e4f9e3d4-94dd-5883-9d79-f7a8779b3c99'),
    ('Shireinu Volume II', 'Mi Chamochah', '2e8ce451-ba77-5bdf-b5e1-e257dc45ccbf'),
    ('Shireinu Volume II', 'Mi Chamochah', 'a82be842-81ac-54bc-95c7-f45559b983ce'),
    ('Shireinu Volume II', 'Mi Chamochah', '540e66d9-ec43-5f1c-aaa5-eb3c51430dbd'),
    ('Shireinu Volume II', 'Mi Chamochah', '75649f35-24eb-5b31-ab59-6729ad3b3dab'),
    ('Shireinu Volume II', 'Mi Chamochah', '5574b88a-c551-5e20-9426-f4afd20eeeec'),
    ('Shireinu Volume II', 'Mi Chamochah', '24b7b9a4-c090-529e-b269-a50d6a1f9832'),
    ('Shireinu Volume II', 'Mi Chamochah', 'e7a292e4-74b6-5902-812b-e37745b4b1e0'),
    ('Shireinu Volume II', 'Mi Chamochah', '36962cac-a284-537e-a9ca-8a51aef47246'),
    ('Shireinu Volume II', 'Mi Chamochah', '16f85416-db52-5ccd-bfef-0ba01a66b6ac'),
    ('Shireinu Volume II', 'Mi Chamochah', '81ea8315-ab5a-51ca-a546-dec2c7030f7c'),
    ('Shireinu Volume II', 'Mi Chamochah', '94bf08a1-c4ab-5fe4-bb9a-72b0df4d5f31'),
    ('Shireinu Volume II', 'Mi Chamochah', 'f4c78c89-deda-5c70-8591-817046d7e11c'),
    ('Shireinu Volume II', 'Mi Chamochah', '28353f75-087e-5261-bfe0-9033d70a557d'),
    ('Shireinu Volume II', 'Mi Chamochah', '4d4a1af7-5762-5919-9a47-35fbe319b2e5'),
    ('Shireinu Volume II', 'Mi Chamochah', '101a6d12-034b-5054-aa88-ed2523de8201'),
    ('Shireinu Volume II', 'Mi Chamochah', 'b35aeb48-d9aa-5319-907f-a0420500fe49'),
    ('Shireinu Volume II', 'Standing at the Sea', 'c01ae3aa-466d-5a54-92d6-f5e72fac6065'),
    ('Shireinu Volume II', 'Hashkiveinu', 'dfa75f38-6308-5087-b5d7-2b2d16d4cefd'),
    ('Shireinu', 'Hashkiveinu', '7b790363-a590-5392-8321-459449c202e3'),
    ('Shireinu Volume II', 'Hashkiveinu', 'f73faf47-9fe5-5319-8a3f-6cb0e5775089'),
    ('Shireinu Volume II', 'Hashkiveinu', '3e7e7e47-18c3-595e-af47-5464ee2060c8'),
    ('Shireinu Volume II', 'Hashkiveinu', '1377bed2-13f2-59a4-b359-c7974205e9d9'),
    ('Shireinu Volume II', 'Hashkiveinu', 'bdd5598b-de8b-52a5-aeac-f26eba3313a4'),
    ('Shireinu Volume II', 'Hashkiveinu', 'b3ae5b1a-c7a7-5fe5-aca3-69377bef0551'),
    ('Shireinu Volume II', 'Hashkiveinu', '39a39136-e137-562f-97dd-71f0d2f7d8e5'),
    ('Shireinu Volume II', 'Hashkiveinu', 'edaeb173-3ca6-55e2-9e76-f8025f46b8f2'),
    ('Shireinu Volume II', 'Hashkiveinu', '75c8e4f7-dffa-5563-97ec-e9d383a09e5a'),
    ('Shireinu', 'Ufros Aleinu', '07ef91cf-c10d-537d-a2bd-b8f1d7d258c5'),
    ('Shireinu Volume II', 'HaPoreis Sukat Shalom', 'ec87838a-f4f1-558a-bf45-0e14c81cc7fe'),
    ('Shireinu', 'HaPoreis Sukat Shalom', '15275a80-b0c6-5515-818a-d5b623a5e89f'),
    ('Shireinu Volume II', 'V''sham''ru', '52b627fa-d11f-51d5-a9ef-1bfecc2effef'),
    ('Shireinu', 'V''sham''ru', '0b640561-bc21-50ba-ab8f-cabd401ffa5a'),
    ('Shireinu Volume II', 'V''sham''ru', 'd76fe757-2d99-58c8-9522-97fc4938fb37'),
    ('Shireinu Volume II', 'V''sham''ru', 'c8ab04bf-5d86-5778-b641-4ec15e505b72'),
    ('Shireinu Volume II', 'V''sham''ru', 'debbfb00-9dfa-52f7-a929-a3a1310ad507'),
    ('Shireinu', 'V''sham''ru', '1ba3ec72-2a66-523d-8654-4b16811b1e04'),
    ('Shireinu Volume II', 'V''sham''ru', '24ec8595-4666-58d0-afbe-1a73cb07a624'),
    ('Shireinu Volume II', 'Yism''chu V''mal''chut''cha', '95d88f7a-5be3-5009-ac3a-f7be0ebf9b75'),
    ('Shireinu', 'Yism''chu V''mal''chut''cha', 'dd061e36-16db-54e8-b698-98b4f9515f52'),
    ('Shireinu', 'Yism''chu V''mal''chut''cha', '3de21502-0cae-5dfa-a218-14c99fea01d2'),
    ('Shireinu', 'Yism''chu V''mal''chut''cha', 'a7b4e78c-9d9b-5b39-a03c-823e6657ac7f'),
    ('Shireinu Volume II', 'Adonai S''fatai', '4d04a2f3-c4f0-5ce4-ba10-3c2a2dc0580a'),
    ('Shireinu Volume II', 'Adonai S''fatai', '41df4935-e63d-5a3b-aad2-7def410636e6'),
    ('Shireinu Volume II', 'Adonai S''fatai', 'b373856a-6d33-54f4-abea-ecd1c0362d80'),
    ('Shireinu Volume II', 'Adonai S''fatai', '62ba458f-fe07-5cab-a4aa-7c34f47d3595'),
    ('Shireinu Volume II', 'Adonai S''fatai', 'cd57b130-291b-5abd-8e62-23722c334c8c'),
    ('Shireinu Volume II', 'Adonai S''fatai', '612cb15c-cb52-5dd5-82eb-52ef1e37c4fe'),
    ('Shireinu Volume II', 'Adonai S''fatai', '699c1a44-4ac3-5523-8359-e6c59386632b'),
    ('Shireinu', 'Adonai S''fatai', '8841af2e-a461-5bb1-8eeb-69fc35f0ae17'),
    ('Shireinu', 'Avot V''Imahot', '772b4dd6-2e42-577b-8e24-1f156ddef3cb'),
    ('Shireinu', 'G''vurot', '59e68eac-3de0-55c1-9a4a-41f7fbc32b2f'),
    ('Shireinu Volume II', 'Atah Kadosh', '8459fc7a-0b91-5bdc-bb4b-69d17f95fd5e'),
    ('Shireinu Volume II', 'Yah Anah Emtzaacha', '7d5be90f-cc24-5b99-8e64-04f15d994bb8'),
    ('Shireinu Volume II', 'Yah Anah Emtzaacha', '94aa60a1-45c4-595e-9cfd-e60cfad960b9'),
    ('Shireinu Volume II', 'R''tzeih', 'e759c729-f08a-5509-aa6d-5f840bb5baa9'),
    ('Shireinu', 'Modim Anachnu Lach', '666ac7e8-ba89-5ab1-bfa8-c6a88b3f739f'),
    ('Shireinu', 'Modim Anachnu Lach', '93da221c-9f12-594d-a4ed-24be98b319b3'),
    ('Shireinu Volume II', 'Modim Anachnu Lach', '4ce4fd97-43a7-50e0-a71f-e4b15a80f79f'),
    ('Shireinu Volume II', 'Modim Anachnu Lach', '328068f8-c4d2-583b-9865-670e3b59cc53'),
    ('Shireinu Volume II', 'Modim Anachnu Lach', '8319f921-7a8a-5519-884a-54c6cf37dfea'),
    ('Shireinu Volume II', 'Selah', '620e317a-106b-56e1-8bc4-049baf07eb99'),
    ('Shireinu Volume II', 'Shalom Rav', '87dc06ff-e63c-56a8-b0ca-e0f8582939b8'),
    ('Shireinu', 'Shalom Rav', '84a3d31d-bc7b-4a72-b4b6-274eaf0f558c'),
    ('Shireinu Volume II', 'Shalom Rav', 'ed9a1b6a-8997-5bd7-8a8f-b5baab05db8f'),
    ('Shireinu', 'Lo Yisa Goi', 'ba03e168-354d-5f68-82ee-927018788059'),
    ('Shireinu', 'Lo Yisa Goi', '529ba077-bded-5a2d-b1bb-e4be6a118a1d'),
    ('Shireinu Volume II', 'Anymore', '88f55d46-64e5-5591-a62f-98dc740f1e4f'),
    ('Shireinu Volume II', 'Elohai, N''tzor', '3ff90df7-f2bf-5544-8501-e814a7a4c457'),
    ('Shireinu Volume II', 'Yih''yu L''ratzon', 'f7c4b229-d543-5757-838c-35a1c8a5a90b'),
    ('Shireinu Volume II', 'Yih''yu L''ratzon', '87b4c153-551d-5077-8a54-c79194c9eb48'),
    ('Shireinu Volume II', 'Yih''yu L''ratzon', '53a54ee1-9a80-5232-aebb-13375257e61f'),
    ('Shireinu Volume II', 'Yih''yu L''ratzon', 'fa71156f-7694-52bb-9120-f6614da09e00'),
    ('Shireinu Volume II', 'Yih''yu L''ratzon / Oseh Shalom', 'a55327bb-85bd-58d1-9c66-81065bbc5fb5'),
    ('Shireinu', 'Yih''yu L''ratzon', '6f8218fe-6ab3-5b01-91a7-944a88bc5a6a'),
    ('Shireinu', 'Yih''yu L''ratzon', 'c7b705da-5f96-52d0-934b-f08fe03f863e'),
    ('Shireinu', 'May the Words', '0247d9d5-d41f-58ab-b047-cbe4013f9470'),
    ('Shireinu', 'May the Words', '9acbea03-871f-522e-847b-5b2f6f39e8b7'),
    ('Shireinu Volume II', 'Oseh Shalom', 'fc5b260b-6ae0-5d71-8ec9-014126aa8072'),
    ('Shireinu', 'Oseh Shalom', '5fe09786-805e-5ac1-ba64-21f93ef0dfd1'),
    ('Shireinu', 'Oseh Shalom', '4ea820ab-db2d-4fbc-baf7-f35ade78e4a5'),
    ('Shireinu', 'Oseh Shalom', 'd7928174-cd0e-49ba-b4a5-16cd0a41b3a1'),
    ('Shireinu Volume II', 'Oseh Shalom', '617310df-6a07-4301-bad4-77a48643475f'),
    ('Shireinu Volume II', 'Oseh Shalom', '53611b0d-91d8-5a22-a639-5276315f6598'),
    ('Shireinu', 'Oseh Shalom', '679a5c40-0db7-42e6-8dab-35ac376dca2a'),
    ('Shireinu Volume II', 'Oseh Shalom', '8ff90feb-46ab-537b-9840-31d09ebab1fa'),
    ('Shireinu Volume II', 'Oseh Shalom', '9b2b2e2d-0206-5c04-a9e4-a2b23671b95e'),
    ('Shireinu Volume II', 'Oseh Shalom', '58ca8ab2-0e89-45b2-8284-53705b329f22'),
    ('Shireinu', 'Oseh Shalom', 'c3ac11c1-f8e3-5f5a-a1c8-bdaa7e4e2323'),
    ('Shireinu Volume II', 'Oseh Shalom', 'b741b916-6cfc-544f-bc13-041cc815766e'),
    ('Shireinu Volume II', 'Oseh Shalom', '5830c612-b3f7-5daa-b9cf-3bc453e21aa0'),
    ('Shireinu Volume II', 'Oseh Shalom', '1f45c7ad-61dc-4e30-bda4-314df0a5bb02'),
    ('Shireinu Volume II', 'Oseh Shalom', '18ff7287-fd40-54c9-9772-5ff633f827dc'),
    ('Shireinu', 'Mi Shebeirach', '3bf23353-feb9-599b-9c26-cf3dcea8e9a6'),
    ('Shireinu', 'Mi Shebeirach', '2592776d-9f3d-5b3c-aecd-9f41b749ac97'),
    ('Shireinu Volume II', 'Mi Shebeirach', 'e0163f47-e174-5bba-8f4b-57eec0fad81d'),
    ('Shireinu Volume II', 'Mi Shebeirach', '1911ecf2-e682-5644-bc3a-fd8bfe6307c5'),
    ('Shireinu', 'Eil Na R''fa Na Lah', '6f0f3b77-3753-513e-9cdf-a3318258a676'),
    ('Shireinu Volume II', 'Eil Na R''fa Na Lah', '642a8a6e-ea10-5c6c-a675-6a505a83d984'),
    ('Shireinu', 'Aleinu L''shabei-ach', '5f243ebd-af28-5344-919a-38d3be15626c'),
    ('Shireinu Volume II', 'Aleinu L''shabei-ach', 'bbba9aea-9d9e-53d8-937f-43cb8d97e2e0'),
    ('Shireinu', 'Aleinu L''shabei-ach', '3ca6231a-2eeb-5f44-9c44-d5dd35321ed7'),
    ('Shireinu', 'Aleinu L''shabei-ach', 'cab42aa9-2046-5732-a2f0-83b1cc72e40a'),
    ('Shireinu', 'Vaanachnu', '64802e40-cdd3-51af-9c39-134b333359ef'),
    ('Shireinu', 'Shehu Noteh Shamayim', 'a51b6ea0-c41b-5c87-a1ba-e90df16adf83'),
    ('Shireinu Volume II', 'Vahasheivota / V''ne-emar', 'b5381b00-4feb-5d1a-94ba-c8d66c263399'),
    ('Shireinu', 'Adon Olam', '9c87e478-25ac-5dff-bce8-e318740a7df6'),
    ('Shireinu', 'Adon Olam', '47625fe8-fd2e-432f-a2ed-d788dbe9e9df'),
    ('Shireinu', 'Adon Olam', '0554caba-bb85-588b-9784-52a53a4b2cb1'),
    ('Shireinu Volume II', 'Adon Olam', '48f52227-4d93-5b5b-8f30-2d7b4f1fbdc8'),
    ('Shireinu Volume II', 'Adon Olam', 'f13af223-290c-596c-8332-131942e2ae8c'),
    ('Shireinu Volume II', 'Adon Olam', '8d7ea5ba-89f9-50d3-a1df-83f7a96782c4'),
    ('Shireinu', 'Ein K''Eloheinu', '4a577876-2832-5044-8d85-4d0d6257d336'),
    ('Shireinu', 'Ein K''Eloheinu', 'cfec6477-1a62-5582-ab91-0ab5b9a0033a'),
    ('Shireinu', 'Ein K''Eloheinu', '0266621e-2f32-5bba-b25c-ebfb9a7793df'),
    ('Shireinu Volume II', 'Ein K''Eloheinu', '9ff01849-a8cd-5dca-9070-bb4760ba818e')
  ) v(collection, title, song_id)
  join public.collections c on c.name = v.collection and c.kind = 'songbook'
  where not exists (select 1 from public.collection_entries e where e.collection_id = c.id and e.song_id = v.song_id::uuid);

end $$;

-- Jewish songs are known by who wrote the melody, so their cards show the composer (or the
-- tradition) rather than a performer. Only cards still showing the subtitle they had when this
-- was written are changed. Songs known by their performers (Light One Candle, One Day,
-- Sunrise Sunset) keep them. Ids that don't exist, as on a local database, change nothing.
update public.songs s set display_artist = v.new_display, card_line = 'writers', known_by_recording = false
from (values
  ('6f4a463a-6ab0-4eb8-8acf-c937601db9dd'::uuid, 'ACC Cantors Choir', 'Eliezer Mordecai Gerovitsch'),
  ('47625fe8-fd2e-432f-a2ed-d788dbe9e9df'::uuid, 'Uzi Hitman', 'Uzi Hitman'),
  ('b2e19d23-1f26-4b8e-af86-cbb1e46a1468'::uuid, null, 'Shlomo Carlebach'),
  ('d9434d30-4af9-4ec2-aabc-88a661ecb9a8'::uuid, 'Debbie Friedman', 'Debbie Friedman'),
  ('90b44212-5c43-4ca9-80f0-f4ef99073771'::uuid, 'Joey Weisenberg', 'Joey Weisenberg'),
  ('78ae8de1-6648-4b84-8d6f-0659e65ad2fb'::uuid, 'Motty Steinmetz', 'Shmuel Brazil'),
  ('3b3b351d-b6b7-4a4e-b6e6-3e12c578ce70'::uuid, 'Debbie Friedman', 'Debbie Friedman'),
  ('2d66688f-2cac-45fd-b523-2db9240782b5'::uuid, 'Shlomo Carlebach', 'Shlomo Carlebach'),
  ('994e5c82-2783-4919-b902-3d5dac9898b8'::uuid, null, 'David Zehavi'),
  ('ce3a0551-d026-40dc-9e76-be56f088d629'::uuid, null, 'Shlomo Carlebach'),
  ('4d50874d-f23d-49cd-a4d4-12c6d84a4e24'::uuid, null, 'Tanchum Portnoy'),
  ('98a11619-12bf-4934-a87d-32464e035401'::uuid, 'Isaac Zones', 'Traditional Israeli'),
  ('85d38e8f-6855-498d-805f-aae3a43a6c7b'::uuid, 'Unknown recording artist', 'Moshe Jacobson'),
  ('0c289433-56d1-4dd3-9513-1db1eb61aaef'::uuid, 'Barenaked Ladies', 'Samuel E. Goldfarb'),
  ('4b78a9ba-c53f-4fcd-9996-1d7caba04775'::uuid, null, 'Craig Taubman'),
  ('3ced0d0e-78db-42b0-9c1e-083a25a9a8d2'::uuid, null, 'Traditional Ashkenazi'),
  ('fa3e50c2-8f03-47ee-9ed8-f209f099f491'::uuid, 'PS22 Chorus', 'Menashe Ravina'),
  ('916343db-6289-46f8-82d1-530c21bb4b32'::uuid, 'Debbie Friedman', 'Debbie Friedman'),
  ('5bd95b8b-d554-4fa1-89fb-78008eb0a2fb'::uuid, 'Kol B''Seder', 'Jeff Klepper, Dan Freelander'),
  ('310d7af7-689d-4fe3-8730-63459cc23c4f'::uuid, 'Cindy Paley', 'Daniel Sambursky'),
  ('3e36f141-893e-4f41-8d82-fa41a2b67f14'::uuid, 'Idina Menzel', 'Flory Jagoda'),
  ('2ded7d41-9239-48ca-b8ae-2673702012e4'::uuid, 'Maccabeats', 'Traditional Yiddish'),
  ('4ea820ab-db2d-4fbc-baf7-f35ade78e4a5'::uuid, 'Debbie Friedman', 'Debbie Friedman'),
  ('617310df-6a07-4301-bad4-77a48643475f'::uuid, 'Elana Jagoda', 'Elana Jagoda'),
  ('1f45c7ad-61dc-4e30-bda4-314df0a5bb02'::uuid, 'Nava Tehila', 'Yoel Sykes'),
  ('66236ef3-4f18-4e3b-922e-f428bbe6fe52'::uuid, 'Shlomo Carlebach', 'Shlomo Carlebach'),
  ('d7928174-cd0e-49ba-b4a5-16cd0a41b3a1'::uuid, 'Yigal Bashan', 'Nurit Hirsh'),
  ('0c39ec18-d820-47a5-b27e-4961467b4e41'::uuid, 'Shimon Yifrach', 'Traditional Moroccan'),
  ('232d1921-6af8-4f7b-88f1-165cd5cd336c'::uuid, 'Yaakov Shwekey', 'Shmuel Brazil'),
  ('67a7f24f-ec5c-4152-a7ef-7ac95ba0375b'::uuid, 'Rachel Brook & Azi Schwartz', 'Israel Goldfarb, Samuel E. Goldfarb'),
  ('373c858f-6c18-4238-bb2e-99c8193dc7b7'::uuid, 'The Weavers', 'Traditional Israeli'),
  ('84a3d31d-bc7b-4a72-b4b6-274eaf0f558c'::uuid, 'Kol B''Seder', 'Jeff Klepper, Dan Freelander'),
  ('6770e2d7-789e-48d6-8d39-cea2ccff783e'::uuid, 'Kenny Ellis', 'Traditional Israeli'),
  ('e23bc63d-f142-40c6-b5be-7f4d9d980d76'::uuid, 'Israeli Ladino Orchestra', 'Traditional Sephardic'),
  ('d4df6ff4-2302-4efa-a22f-888ab45b60e6'::uuid, 'Batya Levine', 'Batya Levine')
) v(id, old_display, new_display)
where s.id = v.id
  and coalesce(nullif(s.display_artist, ''), '') in (coalesce(v.old_display, ''), v.new_display);

-- Refresh planner statistics so search stays fast straight after this load (ENG-246).
analyze public.songs, public.texts, public.text_titles, public.text_versions, public.text_credits,
  public.text_sources, public.song_alternate_titles, public.people, public.artists, public.song_composers,
  public.song_lyricists, public.song_recording_artists, public.song_tags, public.collections,
  public.collection_entries;
