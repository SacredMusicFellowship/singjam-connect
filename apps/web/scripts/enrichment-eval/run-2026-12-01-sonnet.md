# Enrichment test 2026-12-01

**79 wrong fields** of 625 scored, 83 songs, $1.86 ($0.022 a song).

| Field | Right | Blank | Wrong | Wrong % |
| :- | -: | -: | -: | -: |
| composers | 34 | 39 | 7 | 9% |
| lyricists | 39 | 35 | 4 | 5% |
| genres | 41 | 13 | 22 | 29% |
| languages | 76 | 1 | 3 | 4% |
| cultures | 45 | 20 | 7 | 10% |
| forms | 24 | 11 | 9 | 20% |
| communities | 22 | 9 | 14 | 31% |
| productions | 5 | 3 | 1 | 11% |
| year_written | 8 | 28 | 0 | 0% |
| recording_year | 18 | 9 | 5 | 16% |
| first_line | 45 | 21 | 7 | 10% |
| **All** | 357 | 189 | 79 | 13% |

| Kind | Right | Blank | Wrong | Wrong % |
| :- | -: | -: | -: | -: |
| carol | 42 | 12 | 11 | 17% |
| children | 14 | 17 | 1 | 3% |
| folk | 21 | 15 | 3 | 8% |
| hymn | 58 | 14 | 17 | 19% |
| ilahi | 8 | 24 | 0 | 0% |
| jewish | 24 | 32 | 10 | 15% |
| nigun | 4 | 8 | 1 | 8% |
| non-english | 15 | 10 | 10 | 29% |
| pop | 64 | 15 | 10 | 11% |
| shanty | 16 | 5 | 1 | 5% |
| show | 44 | 7 | 8 | 14% |
| spiritual | 12 | 6 | 3 | 14% |
| worship | 35 | 24 | 4 | 6% |

| Model | Calls | Input | Cache read | Cache write | Output | Cost |
| :- | -: | -: | -: | -: | -: | -: |
| claude-sonnet-5-5 | 143 | 56993 | 211569 | 19535 | 45574 | $0.64 |
| gpt-5.5 | 90 | 116513 | 25600 | 0 | 20779 | $1.22 |

## Wrong fields

- Can't Help Falling In Love · genres: expected ["Pop"], got ["Soft Rock"]
- Can't Help Falling In Love · productions: expected [], got ["Blue Hawaii"]
- Dreams · genres: expected ["Alternative Rock","Pop"], got ["Alternative Rock","Pop","Indie Rock"]
- Fire and Rain · genres: expected ["Folk","Soft Rock"], got ["Soft Rock","Folk Rock"]
- Fire and Rain · first_line: expected "Just yesterday morning, they let me know you were gone", got "Just yesterday mornin', they let me know you were gone"
- Into the Mystic · genres: expected ["Classic Rock","Folk Rock"], got ["Folk Rock","Soft Rock"]
- Killing Me Softly · genres: expected ["Soul"], got ["Pop","Soul"]
- Killing Me Softly · recording_year: expected 1972, got 1973
- Kiss From a Rose · genres: expected ["Pop"], got ["Soul","Pop"]
- Our House · genres: expected ["Folk Rock"], got ["Soft Rock","Folk Rock"]
- Colors of the Wind · first_line: expected "You think I'm an ignorant savage", got "You think you own whatever land you land on"
- My Favorite Things · genres: expected ["Broadway & Musical Theatre","Jazz"], got ["Broadway & Musical Theatre"]
- Over the Rainbow · lyricists: expected ["Yip Harburg"], got ["E. Y. Harburg"]
- Over the Rainbow · genres: expected ["Film & TV","Jazz"], got ["Film & TV","Pop"]
- Part of Your World · genres: expected ["Disney & Animation"], got ["Disney & Animation","Film & TV","Broadway & Musical Theatre"]
- Part of Your World · first_line: expected "Look at this stuff, isn't it neat?", got "Maybe he's right"
- Rainbow Connection · genres: expected ["Film & TV","Folk"], got ["Film & TV","Pop"]
- Rainbow Connection · recording_year: expected 1979, got 2001
- Center · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- No One Like You Lord (We Crown You) · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- The Lion and the Lamb · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- What a God · communities: expected ["Pentecostal/Charismatic"], got ["Christian"]
- Bringing in the Sheaves · communities: expected ["Protestant"], got ["Christian"]
- Canticle of the Turning · genres: expected ["Sacred"], got ["Sacred","Folk"]
- I Heard the Voice of Jesus Say · composers: expected ["Traditional"], got ["Ralph Vaughan Williams, 1872-1958"]
- I Heard the Voice of Jesus Say · composers: expected ["John B. Dykes"], got ["Ralph Vaughan Williams, 1872-1958"]
- I Heard the Voice of Jesus Say · cultures: expected ["English","Scottish"], got ["Scottish"]
- I’ll Fly Away · genres: expected ["Country Gospel","Folk"], got ["Country Gospel","Bluegrass"]
- I’ll Fly Away · recording_year: expected 1940, got 2000
- I’ll Fly Away · first_line: expected "Some glad morning when this life is over, I'll fly away", got "Some bright morning when this life is o'er"
- Leaning on the Everlasting Arms · lyricists: expected ["Elisha Hoffman","Anthony J. Showalter"], got ["Elisha A. Hoffman"]
- Leaning on the Everlasting Arms · communities: expected ["Protestant"], got ["Christian"]
- Let There Be Peace on Earth · composers: expected ["Sy Miller"], got ["Jill Jackson"]
- Let There Be Peace on Earth · lyricists: expected ["Jill Jackson"], got ["Jill Jackson","Sy Miller"]
- Love Divine, All Loves Excelling · cultures: expected ["American","English"], got ["English"]
- Love Divine, All Loves Excelling · composers: expected ["William Rowlands"], got ["John Zundel"]
- Love Divine, All Loves Excelling · cultures: expected ["English","Welsh"], got ["English"]
- Love Divine, All Loves Excelling · composers: expected ["Rowland H. Prichard"], got ["John Zundel"]
- Love Divine, All Loves Excelling · cultures: expected ["English","Welsh"], got ["English"]
- Angels We Have Heard on High · cultures: expected ["English","French"], got ["French"]
- Angels We Have Heard on High · forms: expected ["Carol","Hymn"], got ["Carol"]
- Away in a Manger · forms: expected ["Carol","Hymn"], got ["Carol"]
- Away in a Manger · forms: expected ["Carol","Hymn"], got ["Carol","Lullaby"]
- Here We Come A-Wassailing · genres: expected ["Folk"], got ["Folk","Sacred"]
- O Little Town of Bethlehem · composers: expected ["Traditional"], got ["Lewis H. Redner"]
- O Little Town of Bethlehem · cultures: expected ["American","English"], got ["American"]
- O Little Town of Bethlehem · forms: expected ["Carol","Hymn"], got ["Carol"]
- O Little Town of Bethlehem · forms: expected ["Carol","Hymn"], got ["Carol"]
- People, Look East · genres: expected ["Folk","Sacred"], got ["Sacred"]
- Sleigh Ride · recording_year: expected 1949, got 1963
- I've Got Peace Like a River · communities: expected ["Black Church (US)"], got ["Christian"]
- This Little Light of Mine · genres: expected ["Children's Music","Spiritual"], got ["Traditional Gospel","Children's Music","Folk"]
- This Little Light of Mine · communities: expected ["Black Church (US)"], got ["Christian"]
- Liverpool Judies · forms: expected ["Shanty"], got ["Sea song"]
- Down by the Bay · genres: expected ["Children's Music"], got ["Children's Music","Folk"]
- House of the Rising Sun · genres: expected ["Classic Rock","Folk"], got ["Folk"]
- House of the Rising Sun · forms: expected [], got ["Ballad"]
- The Wild Rover · forms: expected [], got ["Drinking song"]
- Adon Olam · forms: expected ["Piyyut"], got ["Hymn"]
- Eilecha · communities: expected ["Jewish"], got ["Carlebach"]
- Hinei Ma Tov · first_line: expected "Hinei ma tov umah na'im", got "Hinei ma tov uma na'im"
- Miriam's Song · genres: expected ["Contemporary Jewish"], got ["Contemporary Jewish","Folk"]
- Miriam's Song · languages: expected ["English"], got ["English","Hebrew"]
- Miriam's Song · communities: expected ["Jewish"], got ["Reform"]
- Oh Hanukkah · languages: expected ["English"], got ["English","Yiddish"]
- Oh Hanukkah · communities: expected ["Jewish"], got ["Ashkenazi"]
- Oh Hanukkah · first_line: expected "Hanukkah, oh Hanukkah, come light the menorah", got "Oh Hanukkah, Oh Hanukkah, come light the menorah"
- Shalom Aleichem · communities: expected ["Ashkenazi"], got ["Jewish"]
- Bina's Niggun · communities: expected ["Rising Song (Hadar)"], got ["Neo-Hasidic"]
- Chan Chan · composers: expected ["Compay Segundo"], got ["Francisco Repilado"]
- Chan Chan · lyricists: expected ["Compay Segundo"], got ["Francisco Repilado"]
- Chan Chan · genres: expected ["Latin"], got ["Latin","Folk"]
- Chan Chan · recording_year: expected 1992, got 1997
- Dahil Sa Iyo · languages: expected ["Filipino"], got ["Tagalog"]
- Feliz Navidad · genres: expected ["Pop"], got ["Pop","Latin"]
- Feliz Navidad · cultures: expected ["American","Puerto Rican"], got ["Puerto Rican"]
- Ocho Kandelikas · first_line: expected "Hanukka linda sta aki", got "Chanukah linda sta aki"
- Shalom Aleichem · genres: expected ["Sacred"], got ["Sacred","Folk"]
- Shalom Aleichem · communities: expected ["Moroccan"], got ["Jewish"]
