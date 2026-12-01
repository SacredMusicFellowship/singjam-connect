# Enrichment test 2026-12-01: Opus run re-scored with Wikidata

**77 wrong fields** of 628 scored, 83 songs, $3.06 ($0.037 a song).

| Field | Right | Blank | Wrong | Wrong % |
| :- | -: | -: | -: | -: |
| composers | 46 | 30 | 4 | 5% |
| lyricists | 47 | 29 | 3 | 4% |
| genres | 49 | 5 | 22 | 29% |
| languages | 78 | 0 | 2 | 3% |
| cultures | 46 | 17 | 9 | 13% |
| forms | 30 | 7 | 9 | 20% |
| communities | 25 | 5 | 15 | 33% |
| productions | 7 | 1 | 1 | 11% |
| year_written | 14 | 22 | 0 | 0% |
| recording_year | 18 | 9 | 5 | 16% |
| first_line | 50 | 16 | 7 | 10% |
| **All** | 410 | 141 | 77 | 12% |

| Kind | Right | Blank | Wrong | Wrong % |
| :- | -: | -: | -: | -: |
| carol | 48 | 7 | 10 | 15% |
| children | 19 | 12 | 2 | 6% |
| folk | 23 | 12 | 5 | 13% |
| hymn | 67 | 7 | 15 | 17% |
| ilahi | 12 | 19 | 1 | 3% |
| jewish | 28 | 29 | 9 | 14% |
| nigun | 9 | 3 | 2 | 14% |
| non-english | 19 | 9 | 7 | 20% |
| pop | 69 | 12 | 8 | 9% |
| shanty | 17 | 4 | 1 | 5% |
| show | 46 | 5 | 8 | 14% |
| spiritual | 16 | 3 | 2 | 10% |
| worship | 37 | 19 | 7 | 11% |

| Model | Calls | Input | Cache read | Cache write | Output | Cost |
| :- | -: | -: | -: | -: | -: | -: |
| claude-opus-5-5 | 142 | 51076 | 212282 | 21830 | 68657 | $1.73 |
| gpt-5.5 | 90 | 138273 | 3840 | 0 | 21116 | $1.33 |

## Wrong fields

- Can't Help Falling In Love · productions: expected [], got ["Blue Hawaii"]
- Fire and Rain · genres: expected ["Folk","Soft Rock"], got ["Soft Rock","Folk Rock"]
- Fire and Rain · first_line: expected "Just yesterday morning, they let me know you were gone", got "Just yesterday mornin', they let me know you were gone"
- Into the Mystic · genres: expected ["Classic Rock","Folk Rock"], got ["Folk Rock","Soul","Soft Rock"]
- Killing Me Softly · genres: expected ["Soul"], got ["Soul","Pop"]
- Killing Me Softly · recording_year: expected 1972, got 1973
- Kiss From a Rose · genres: expected ["Pop"], got ["Soft Rock","Soul"]
- Our House · genres: expected ["Folk Rock"], got ["Soft Rock","Folk Rock"]
- Colors of the Wind · first_line: expected "You think I'm an ignorant savage", got "You think you own whatever land you land on"
- I'll Make a Man Out of You · genres: expected ["Disney & Animation"], got ["Disney & Animation","Film & TV","Pop"]
- My Favorite Things · genres: expected ["Broadway & Musical Theatre","Jazz"], got ["Broadway & Musical Theatre"]
- My Favorite Things · recording_year: expected 1959, got 1965
- Over the Rainbow · genres: expected ["Film & TV","Jazz"], got ["Film & TV","Pop"]
- Part of Your World · genres: expected ["Disney & Animation"], got ["Disney & Animation","Film & TV","Broadway & Musical Theatre"]
- Part of Your World · first_line: expected "Look at this stuff, isn't it neat?", got "Maybe he's right"
- Rainbow Connection · genres: expected ["Film & TV","Folk"], got ["Film & TV","Pop"]
- Center · composers: expected ["Abbie Gamboa","Brian Johnson","Gabriel Gamboa"], got ["Abbie Gamboa"]
- Center · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- Come Jesus Come · communities: expected ["Evangelical"], got ["Christian"]
- Holy Forever · communities: expected ["Evangelical"], got ["Christian"]
- Stand by Me · communities: expected ["Black Church (US)"], got ["Christian"]
- The Lion and the Lamb · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- What a God · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- Bringing in the Sheaves · communities: expected ["Protestant"], got ["Christian"]
- Canticle of the Turning · genres: expected ["Sacred"], got ["Sacred","Folk"]
- Canticle of the Turning · cultures: expected ["Irish"], got ["Irish","American"]
- I Heard the Voice of Jesus Say · cultures: expected ["English","Scottish"], got ["Scottish"]
- I Heard the Voice of Jesus Say · cultures: expected ["English","Scottish"], got ["Scottish"]
- I’ll Fly Away · genres: expected ["Country Gospel","Folk"], got ["Country Gospel","Bluegrass"]
- I’ll Fly Away · recording_year: expected 1940, got 2000
- I’ll Fly Away · first_line: expected "Some glad morning when this life is over, I'll fly away", got "Some bright morning when this life is o'er"
- Leaning on the Everlasting Arms · communities: expected ["Protestant"], got ["Christian"]
- Let There Be Peace on Earth · composers: expected ["Sy Miller"], got ["Jill Jackson"]
- Let There Be Peace on Earth · lyricists: expected ["Jill Jackson"], got ["Jill Jackson","Sy Miller"]
- Love Divine, All Loves Excelling · cultures: expected ["American","English"], got ["English"]
- Love Divine, All Loves Excelling · composers: expected ["William Rowlands"], got ["John Zundel"]
- Love Divine, All Loves Excelling · cultures: expected ["English","Welsh"], got ["English"]
- Love Divine, All Loves Excelling · cultures: expected ["English","Welsh"], got ["English"]
- Angels We Have Heard on High · lyricists: expected ["James Chadwick","Traditional"], got ["James Chadwick"]
- Angels We Have Heard on High · cultures: expected ["English","French"], got ["French"]
- Angels We Have Heard on High · forms: expected ["Carol","Hymn"], got ["Carol"]
- Away in a Manger · forms: expected ["Carol","Hymn"], got ["Carol"]
- Away in a Manger · forms: expected ["Carol","Hymn"], got ["Carol"]
- Here We Come A-Wassailing · genres: expected ["Folk"], got ["Folk","Sacred"]
- O Little Town of Bethlehem · composers: expected ["Traditional"], got ["Lewis H. Redner"]
- O Little Town of Bethlehem · cultures: expected ["American","English"], got ["American"]
- People, Look East · genres: expected ["Folk","Sacred"], got ["Sacred"]
- Sleigh Ride · recording_year: expected 1949, got 1963
- I've Got Peace Like a River · communities: expected ["Black Church (US)"], got ["Christian"]
- This Little Light of Mine · genres: expected ["Children's Music","Spiritual"], got ["Spiritual","Children's Music","Traditional Gospel"]
- Liverpool Judies · forms: expected ["Shanty"], got ["Sea song"]
- Down by the Bay · genres: expected ["Children's Music"], got ["Children's Music","Folk"]
- Down by the Bay · forms: expected [], got ["Call and response"]
- House of the Rising Sun · genres: expected ["Classic Rock","Folk"], got ["Folk"]
- House of the Rising Sun · forms: expected [], got ["Ballad"]
- Star of the County Down · forms: expected [], got ["Ballad"]
- The Wild Rover · forms: expected [], got ["Drinking song"]
- The Wild Rover · first_line: expected "I've been a wild rover for many a year", got "I've been a wild rover for many's the year"
- Adon Olam · forms: expected ["Piyyut"], got ["Hymn"]
- Eilecha · communities: expected ["Jewish"], got ["Carlebach"]
- Miriam's Song · genres: expected ["Contemporary Jewish"], got ["Contemporary Jewish","Folk"]
- Miriam's Song · communities: expected ["Jewish"], got ["Reform"]
- Oh Hanukkah · languages: expected ["English"], got ["English","Yiddish"]
- Oh Hanukkah · communities: expected ["Jewish"], got ["Ashkenazi"]
- Oh Hanukkah · first_line: expected "Hanukkah, oh Hanukkah, come light the menorah", got "Oh Hanukkah, oh Hanukkah, come light the menorah"
- Shalom Aleichem · genres: expected ["Sacred"], got ["Folk","Sacred"]
- Shalom Aleichem · communities: expected ["Ashkenazi"], got ["Jewish"]
- Bina's Niggun · lyricists: expected [], got ["Joey Weisenberg"]
- Bina's Niggun · communities: expected ["Rising Song (Hadar)"], got ["Jewish"]
- Dağlar İle Taşlar İle · genres: expected ["Sacred"], got ["Sacred","Folk"]
- Chan Chan · genres: expected ["Latin"], got ["Latin","Folk"]
- Chan Chan · recording_year: expected 1992, got 1997
- Dahil Sa Iyo · languages: expected ["Filipino"], got ["Tagalog"]
- Feliz Navidad · genres: expected ["Pop"], got ["Pop","Latin"]
- Feliz Navidad · cultures: expected ["American","Puerto Rican"], got ["Puerto Rican"]
- Ocho Kandelikas · first_line: expected "Hanukka linda sta aki", got "Chanukah linda sta aki"
- Shalom Aleichem · communities: expected ["Moroccan"], got ["Jewish"]
