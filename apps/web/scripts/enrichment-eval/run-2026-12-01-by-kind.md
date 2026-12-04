# Enrichment test 2026-12-01

**90 wrong fields** of 626 scored, 83 songs, $3.06 ($0.037 a song).

| Field | Right | Blank | Wrong | Wrong % |
| :- | -: | -: | -: | -: |
| composers | 44 | 31 | 5 | 6% |
| lyricists | 48 | 27 | 3 | 4% |
| genres | 41 | 7 | 28 | 37% |
| languages | 78 | 0 | 2 | 3% |
| cultures | 43 | 18 | 11 | 15% |
| forms | 30 | 5 | 10 | 22% |
| communities | 25 | 3 | 17 | 38% |
| productions | 7 | 1 | 1 | 11% |
| year_written | 13 | 23 | 0 | 0% |
| recording_year | 18 | 8 | 6 | 19% |
| first_line | 47 | 19 | 7 | 10% |
| **All** | 394 | 142 | 90 | 14% |

| Kind | Right | Blank | Wrong | Wrong % |
| :- | -: | -: | -: | -: |
| carol | 48 | 3 | 14 | 22% |
| children | 18 | 12 | 3 | 9% |
| folk | 20 | 14 | 5 | 13% |
| hymn | 56 | 9 | 24 | 27% |
| ilahi | 16 | 16 | 0 | 0% |
| jewish | 26 | 30 | 10 | 15% |
| nigun | 8 | 4 | 1 | 8% |
| non-english | 21 | 7 | 7 | 20% |
| pop | 69 | 11 | 9 | 10% |
| shanty | 17 | 4 | 1 | 5% |
| show | 45 | 3 | 11 | 19% |
| spiritual | 17 | 2 | 2 | 10% |
| worship | 33 | 27 | 3 | 5% |

| Model | Calls | Input | Cache read | Cache write | Output | Cost |
| :- | -: | -: | -: | -: | -: | -: |
| claude-opus-5-5 | 144 | 57738 | 212267 | 16316 | 67706 | $1.71 |
| gpt-5.5 | 91 | 140339 | 0 | 0 | 21687 | $1.35 |

## Wrong fields

- Can't Help Falling In Love · productions: expected [], got ["Blue Hawaii"]
- Fire and Rain · genres: expected ["Folk","Soft Rock"], got ["Folk Rock","Soft Rock"]
- Fire and Rain · first_line: expected "Just yesterday morning, they let me know you were gone", got "Just yesterday mornin', they let me know you were gone"
- Into the Mystic · genres: expected ["Classic Rock","Folk Rock"], got ["Folk Rock","Soul"]
- Killing Me Softly · genres: expected ["Soul"], got ["Soul","Pop"]
- Killing Me Softly · recording_year: expected 1972, got 1973
- Kiss From a Rose · genres: expected ["Pop"], got ["Pop","Soul"]
- Our House · genres: expected ["Folk Rock"], got ["Folk Rock","Soft Rock"]
- Our House · cultures: expected ["American","English"], got ["American"]
- Can You Feel the Love Tonight? · genres: expected ["Disney & Animation","Pop"], got ["Disney & Animation","Film & TV","Pop"]
- Colors of the Wind · genres: expected ["Disney & Animation","Pop"], got ["Disney & Animation","Film & TV","Pop"]
- Colors of the Wind · first_line: expected "You think I'm an ignorant savage", got "You think you own whatever land you land on"
- I'll Make a Man Out of You · genres: expected ["Disney & Animation"], got ["Disney & Animation","Film & TV"]
- My Favorite Things · genres: expected ["Broadway & Musical Theatre","Jazz"], got ["Broadway & Musical Theatre","Film & TV"]
- My Favorite Things · recording_year: expected 1959, got 1965
- Over the Rainbow · genres: expected ["Film & TV","Jazz"], got ["Film & TV","Pop"]
- Part of Your World · genres: expected ["Disney & Animation"], got ["Disney & Animation","Film & TV","Broadway & Musical Theatre"]
- Part of Your World · first_line: expected "Look at this stuff, isn't it neat?", got "Maybe he's right"
- Rainbow Connection · genres: expected ["Film & TV","Folk"], got ["Film & TV","Disney & Animation","Pop"]
- Rainbow Connection · recording_year: expected 1979, got 2001
- Stand by Me · genres: expected ["Traditional Gospel"], got ["Soul","Pop"]
- The Lion and the Lamb · communities: expected ["Pentecostal/Charismatic"], got ["Evangelical","Pentecostal/Charismatic"]
- What a God · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- Bringing in the Sheaves · genres: expected ["Sacred"], got ["Traditional Gospel"]
- Canticle of the Turning · genres: expected ["Sacred"], got ["Sacred","Folk"]
- Canticle of the Turning · cultures: expected ["Irish"], got ["Irish","American"]
- Canticle of the Turning · communities: expected ["Christian"], got ["Catholic"]
- I Heard the Voice of Jesus Say · cultures: expected ["English","Scottish"], got ["Scottish"]
- I Heard the Voice of Jesus Say · communities: expected ["Christian"], got ["Protestant"]
- I Heard the Voice of Jesus Say · composers: expected ["John B. Dykes"], got ["Thomas Tallis"]
- I Heard the Voice of Jesus Say · cultures: expected ["English","Scottish"], got ["Scottish"]
- I Heard the Voice of Jesus Say · communities: expected ["Christian"], got ["Protestant"]
- I’ll Fly Away · genres: expected ["Country Gospel","Folk"], got ["Country Gospel","Traditional Gospel","Bluegrass"]
- I’ll Fly Away · communities: expected ["Christian"], got ["Protestant"]
- I’ll Fly Away · recording_year: expected 1940, got 2000
- I’ll Fly Away · first_line: expected "Some glad morning when this life is over, I'll fly away", got "Some bright morning when this life is o'er"
- Let There Be Peace on Earth · composers: expected ["Sy Miller"], got ["Jill Jackson"]
- Let There Be Peace on Earth · lyricists: expected ["Jill Jackson"], got ["Jill Jackson","Sy Miller"]
- Let There Be Peace on Earth · forms: expected ["Anthem","Hymn"], got ["Hymn"]
- Love Divine, All Loves Excelling · cultures: expected ["American","English"], got ["English"]
- Love Divine, All Loves Excelling · communities: expected ["Christian"], got ["Methodist"]
- Love Divine, All Loves Excelling · composers: expected ["William Rowlands"], got ["John Zundel"]
- Love Divine, All Loves Excelling · cultures: expected ["English","Welsh"], got ["English"]
- Love Divine, All Loves Excelling · communities: expected ["Christian"], got ["Methodist"]
- Love Divine, All Loves Excelling · composers: expected ["Rowland H. Prichard"], got ["John Zundel"]
- Love Divine, All Loves Excelling · cultures: expected ["English","Welsh"], got ["English"]
- Love Divine, All Loves Excelling · communities: expected ["Christian"], got ["Methodist"]
- Angels We Have Heard on High · lyricists: expected ["James Chadwick","Traditional"], got ["James Chadwick"]
- Angels We Have Heard on High · cultures: expected ["English","French"], got ["French"]
- Angels We Have Heard on High · forms: expected ["Carol","Hymn"], got ["Carol"]
- Away in a Manger · forms: expected ["Carol","Hymn"], got ["Carol"]
- Away in a Manger · lyricists: expected ["John T. McFarland","Traditional"], got ["Anonymous","John T. McFarland","Martin Luther"]
- Away in a Manger · forms: expected ["Carol","Hymn"], got ["Carol"]
- Here We Come A-Wassailing · genres: expected ["Folk"], got ["Folk","Sacred"]
- O Little Town of Bethlehem · composers: expected ["Traditional"], got ["Lewis H. Redner"]
- O Little Town of Bethlehem · cultures: expected ["American","English"], got ["American"]
- O Little Town of Bethlehem · communities: expected ["Christian"], got ["Anglican/Episcopal"]
- O Little Town of Bethlehem · communities: expected ["Christian"], got ["Anglican/Episcopal"]
- People, Look East · genres: expected ["Folk","Sacred"], got ["Sacred"]
- People, Look East · forms: expected ["Carol"], got ["Carol","Hymn"]
- Sleigh Ride · recording_year: expected 1949, got 1963
- I've Got Peace Like a River · communities: expected ["Black Church (US)"], got ["Christian"]
- This Little Light of Mine · genres: expected ["Children's Music","Spiritual"], got ["Traditional Gospel","Spiritual","Folk"]
- Liverpool Judies · forms: expected ["Shanty"], got ["Sea song"]
- Baby Beluga · genres: expected ["Children's Music","Folk"], got ["Children's Music"]
- Down by the Bay · genres: expected ["Children's Music"], got ["Children's Music","Folk"]
- Down by the Bay · forms: expected [], got ["Call and response"]
- House of the Rising Sun · genres: expected ["Classic Rock","Folk"], got ["Folk","Blues"]
- House of the Rising Sun · cultures: expected ["American"], got ["Appalachian"]
- House of the Rising Sun · forms: expected [], got ["Ballad"]
- The Wild Rover · forms: expected [], got ["Drinking song"]
- The Wild Rover · first_line: expected "I've been a wild rover for many a year", got "I've been a wild rover for many's the year"
- Adon Olam · forms: expected ["Piyyut"], got ["Hymn"]
- Eilecha · genres: expected ["Contemporary Jewish"], got ["Sacred"]
- Miriam's Song · genres: expected ["Contemporary Jewish"], got ["Contemporary Jewish","Folk"]
- Miriam's Song · communities: expected ["Jewish"], got ["Reform"]
- Oh Hanukkah · languages: expected ["English"], got ["English","Yiddish"]
- Oh Hanukkah · communities: expected ["Jewish"], got ["Ashkenazi"]
- Oh Hanukkah · first_line: expected "Hanukkah, oh Hanukkah, come light the menorah", got "Oh Hanukkah, Oh Hanukkah, come light the menorah"
- Sevivon Sov, Sov, Sov · genres: expected ["Children's Music","Folk"], got ["Folk"]
- Shalom Aleichem · genres: expected ["Sacred"], got ["Sacred","Folk"]
- Shalom Aleichem · communities: expected ["Ashkenazi"], got ["Jewish"]
- Bina's Niggun · communities: expected ["Rising Song (Hadar)"], got ["Jewish"]
- Chan Chan · genres: expected ["Latin"], got ["Latin","Folk"]
- Chan Chan · recording_year: expected 1992, got 1997
- Dahil Sa Iyo · languages: expected ["Filipino"], got ["Tagalog"]
- Feliz Navidad · genres: expected ["Pop"], got ["Latin","Pop"]
- Feliz Navidad · cultures: expected ["American","Puerto Rican"], got ["Puerto Rican"]
- Ocho Kandelikas · first_line: expected "Hanukka linda sta aki", got "Chanukah linda sta aki"
- Shalom Aleichem · communities: expected ["Moroccan"], got ["Jewish"]
