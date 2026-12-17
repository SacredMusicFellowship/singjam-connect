// The vocabularies the automatic song fill may tag songs with: the names of the
// tags table by type, less the headings that only group other tags. Tags are
// capped at 3 per song per type; anything outside these lists is never written.
// The local-database tests (packages/test-fixtures/src/rls) fail when these
// drift from the tags table or its parent links.
export const SONG_TONALITIES = [
  "Major", "Minor", "Dorian", "Phrygian", "Lydian", "Mixolydian",
  "Aeolian", "Locrian", "Harmonic Minor", "Melodic Minor",
  "Pentatonic", "Blues", "Whole Tone", "Chromatic", "Modal",
];

export const SONG_METERS = ["4", "3", "5", "7", "9", "11", "Free", "Irregular"];

export const SONG_GENRES = [
  "Afropop", "Alternative Rock", "Americana", "Barbershop", "Bluegrass", "Blues",
  "Broadway & Musical Theatre", "Cajun & Zydeco", "Calypso", "Cantorial", "Children's Music",
  "Classic Rock", "Contemporary Christian", "Contemporary Gospel", "Contemporary Jewish",
  "Country", "Country Gospel", "Cowboy & Western", "Disco", "Disney & Animation", "Doo-Wop",
  "Film & TV", "Folk", "Folk Rock", "Funk", "Grunge", "Hard Rock", "Hip-Hop & Rap", "Indie Rock",
  "Jam Band", "Jazz", "Kirtan", "Klezmer", "Latin", "Metal", "Motown", "New Wave", "Pop",
  "Progressive Rock", "Psychedelic Rock", "Punk", "Qawwali", "R&B", "Reggae", "Rock", "Rockabilly",
  "Sacred", "Ska", "Soft Rock", "Soul", "Spiritual", "Traditional Gospel",
];

export const SONG_THEMES = [
  "Addiction", "Aging", "Betrayal", "Celebration", "Childhood", "City Life", "Coming of Age",
  "Courage", "Dancing", "Death", "Dreams", "Drinking", "Exile & Migration", "Faith", "Family",
  "Fantasy", "Forgiveness", "Freedom", "Friendship", "Heartbreak", "History", "Home", "Hope",
  "Humor", "Identity", "Joy", "Justice", "Labor & Unions", "Loneliness", "Longing", "Loss", "Love",
  "Memory", "Music", "Mythology", "Nature", "Nostalgia", "Parenthood", "Peace", "Politics",
  "Poverty", "Pride", "Race", "Rebellion", "Romance", "Rural Life", "Satire", "Sea", "Seasons",
  "Shame", "Spirituality", "Storytelling", "Struggle", "Time", "Travel", "Unity", "Wandering",
  "War", "Wealth", "Work", "Youth",
];

// Where a song comes from: nationality, ethnicity or region. Religious traditions are communities.
export const SONG_CULTURES = [
  "Aboriginal Australian", "African American", "African Traditional", "American", "Appalachian",
  "Arab", "Argentine", "Australian", "Bahamian", "Bangladeshi", "Belgian", "Brazilian", "Cajun",
  "Cambodian", "Cameroonian", "Canadian", "Caribbean", "Celtic", "Chilean", "Chinese", "Colombian",
  "Cuban", "Czech", "Danish", "Dutch", "East African", "Egyptian", "English", "Ethiopian",
  "Filipino", "Finnish", "First Nations/Native American", "French", "German", "Ghanaian", "Greek",
  "Gullah Geechee", "Haitian", "Hawaiian", "Hungarian", "Icelandic", "Indian", "Indonesian",
  "Iranian (Persian)", "Irish", "Israeli", "Italian", "Jamaican", "Japanese", "Kenyan", "Korean",
  "Latin American", "Louisiana Creole", "Mexican", "Māori", "Nepali", "New Zealand", "Nigerian",
  "Nordic", "Norwegian", "Pakistani", "Peruvian", "Polish", "Portuguese", "Puerto Rican", "Romani",
  "Romanian", "Russian", "Scottish", "South African", "Spanish", "Sri Lankan", "Swedish", "Swiss",
  "Tex-Mex", "Thai", "Trinidadian", "Turkish", "Ukrainian", "Venezuelan", "Vietnamese", "Welsh",
  "West African", "Yoruba", "Zulu",
];

// What kind of piece a song is, separate from its musical style.
export const SONG_FORMS = [
  "Action song", "Anthem", "Ballad", "Barbershop tag", "Call and response", "Carol", "Chant",
  "Circle song", "Cumulative song", "Drinking song", "Freedom song", "Hymn", "Ilahi", "Lament",
  "Lined hymn", "Liturgical setting", "Lullaby", "Mantra", "Nigun", "Nursery rhyme", "Piyyut",
  "Psalm setting", "Round / Canon", "Sea song", "Shanty", "Singing game", "Work song",
  "Worship song", "Zemer", "Zikr",
];

// When a song is sung. The group headings (Gatherings, Life events, …) are left out: tag the specific occasion.
export const SONG_OCCASIONS = [
  "Advent", "Anniversary", "Baby naming", "Baptism", "Bar/Bat Mitzvah", "Bedside / hospice",
  "Birthday", "Campfire", "Christmas", "Communion", "Easter", "Epiphany",
  "Friday night (Kabbalat Shabbat)", "Funeral and memorial", "Graduation", "Halloween", "Hanukkah",
  "Havdalah", "Holy Week", "Hymn sing", "Kumzitz", "Lent", "New Year", "Passover", "Pentecost",
  "Protest and march", "Pub sing", "Purim", "Retreat", "Rosh Hashanah", "Shabbat",
  "Shabbat table (zemirot)", "Shavuot", "Simchat Torah", "Singalong / hootenanny", "Song circle",
  "Sukkot", "Summer camp", "Thanksgiving", "Tisch", "Tu BiShvat", "Wedding", "Worship service",
  "Yom Kippur",
];

// Religious traditions and the communities inside them. The "Jewish movements" and "Anabaptist" headings are left out.
export const SONG_COMMUNITIES = [
  "Amish", "Anglican/Episcopal", "Antiochian Orthodox", "Ashkenazi", "Baptist",
  "Black Church (US)", "Bobov", "Breslov", "Buddhist", "Catholic", "Chabad",
  "Christian", "Conservative", "Coptic Orthodox", "Eastern Catholic", "Ethiopian (Beta Israel)",
  "Ethiopian Orthodox", "Evangelical", "Ger", "Greek Orthodox", "Hasidic", "Hindu", "Iraqi",
  "Jerrahi", "Jewish", "Karlin", "Latter-day Saints", "Lutheran", "Mennonite", "Methodist",
  "Missionary Baptist", "Mizrahi", "Modern Orthodox", "Modzitz", "Moravian", "Moroccan", "Muslim",
  "Neo-Hasidic", "Orthodox", "Pagan", "Pentecostal/Charismatic", "Persian", "Primitive Baptist",
  "Protestant", "Quaker", "Rastafari", "Reform", "Reformed/Presbyterian", "Renewal",
  "Rising Song (Hadar)", "Roman Catholic", "Russian Orthodox", "Sephardi", "Sikh", "Sufi",
  "Syrian (Aleppo)", "Unitarian Universalist", "Vizhnitz", "Yemenite",
];

export type VocabularyTagType = "genre" | "theme" | "culture" | "form" | "occasion" | "community";

export const SONG_TAG_VOCABULARY: Record<VocabularyTagType, readonly string[]> = {
  genre: SONG_GENRES,
  theme: SONG_THEMES,
  culture: SONG_CULTURES,
  form: SONG_FORMS,
  occasion: SONG_OCCASIONS,
  community: SONG_COMMUNITIES,
};

// Tags that only group others and are never put on a song themselves
// (nothing is tagged plain Gospel or Stage & Screen).
export const TAG_HEADINGS: Record<VocabularyTagType, readonly string[]> = {
  genre: ["Gospel", "Stage & Screen"],
  theme: [],
  culture: [],
  form: [],
  occasion: ["Christian year", "Gatherings", "Jewish holidays", "Life events", "Seasons and holidays"],
  community: ["Anabaptist", "Jewish movements"],
};

// Each tag's parents (tag_relations, kind 'parent'). A tag can have several.
export const TAG_PARENTS: Record<VocabularyTagType, Record<string, readonly string[]>> = {
  genre: {
    "Afropop": ["Pop"], "Alternative Rock": ["Rock"], "Bluegrass": ["Americana", "Country"],
    "Broadway & Musical Theatre": ["Stage & Screen"], "Cajun & Zydeco": ["Americana", "Folk"],
    "Cantorial": ["Sacred"], "Classic Rock": ["Rock"], "Contemporary Christian": ["Sacred"],
    "Contemporary Gospel": ["Gospel"], "Contemporary Jewish": ["Sacred"],
    "Country Gospel": ["Country", "Gospel"], "Cowboy & Western": ["Country", "Folk"], "Disco": ["Pop"],
    "Disney & Animation": ["Stage & Screen"], "Doo-Wop": ["Pop", "R&B"], "Film & TV": ["Stage & Screen"],
    "Folk Rock": ["Americana", "Folk", "Rock"], "Funk": ["R&B"], "Gospel": ["Sacred"], "Grunge": ["Rock"],
    "Hard Rock": ["Rock"], "Indie Rock": ["Rock"], "Jam Band": ["Rock"], "Kirtan": ["Sacred"],
    "Klezmer": ["Folk"], "Metal": ["Rock"], "Motown": ["Pop", "R&B"], "New Wave": ["Pop", "Rock"],
    "Progressive Rock": ["Rock"], "Psychedelic Rock": ["Rock"], "Punk": ["Rock"], "Qawwali": ["Sacred"],
    "Rockabilly": ["Americana", "Rock"], "Soft Rock": ["Pop", "Rock"], "Soul": ["R&B"],
    "Spiritual": ["Sacred"], "Traditional Gospel": ["Gospel"],
  },
  theme: {
    "Faith": ["Spirituality"], "Heartbreak": ["Love"], "Labor & Unions": ["Work"], "Romance": ["Love"],
  },
  culture: {
    "Aboriginal Australian": ["Australian"], "African American": ["American"], "Appalachian": ["American"],
    "Argentine": ["Latin American"], "Bahamian": ["Caribbean"], "Brazilian": ["Latin American"],
    "Cajun": ["American"], "Cameroonian": ["West African"], "Chilean": ["Latin American"],
    "Colombian": ["Latin American"], "Cuban": ["Caribbean", "Latin American"], "Danish": ["Nordic"],
    "Ethiopian": ["East African"], "Finnish": ["Nordic"], "Ghanaian": ["West African"],
    "Gullah Geechee": ["African American"], "Haitian": ["Caribbean"], "Icelandic": ["Nordic"],
    "Irish": ["Celtic"], "Jamaican": ["Caribbean"], "Kenyan": ["East African"],
    "Louisiana Creole": ["American"], "Mexican": ["Latin American"], "Māori": ["New Zealand"],
    "Nigerian": ["West African"], "Norwegian": ["Nordic"], "Peruvian": ["Latin American"],
    "Puerto Rican": ["Caribbean", "Latin American"], "Scottish": ["Celtic"], "Swedish": ["Nordic"],
    "Tex-Mex": ["American"], "Trinidadian": ["Caribbean"], "Venezuelan": ["Latin American"],
    "Welsh": ["Celtic"], "Yoruba": ["West African"], "Zulu": ["South African"],
  },
  form: {
    "Lined hymn": ["Hymn"], "Shanty": ["Sea song", "Work song"],
  },
  occasion: {
    "Advent": ["Christian year"], "Anniversary": ["Life events"], "Baby naming": ["Life events"],
    "Baptism": ["Life events"], "Bar/Bat Mitzvah": ["Life events"], "Bedside / hospice": ["Gatherings"],
    "Birthday": ["Life events"], "Campfire": ["Gatherings"], "Christmas": ["Christian year"],
    "Communion": ["Worship service"], "Easter": ["Christian year"], "Epiphany": ["Christian year"],
    "Friday night (Kabbalat Shabbat)": ["Shabbat"], "Funeral and memorial": ["Life events"],
    "Graduation": ["Life events"], "Halloween": ["Seasons and holidays"], "Hanukkah": ["Jewish holidays"],
    "Havdalah": ["Shabbat"], "Holy Week": ["Christian year"], "Hymn sing": ["Gatherings"],
    "Kumzitz": ["Gatherings"], "Lent": ["Christian year"], "New Year": ["Seasons and holidays"],
    "Passover": ["Jewish holidays"], "Pentecost": ["Christian year"], "Protest and march": ["Gatherings"],
    "Pub sing": ["Gatherings"], "Purim": ["Jewish holidays"], "Retreat": ["Gatherings"],
    "Rosh Hashanah": ["Jewish holidays"], "Shabbat table (zemirot)": ["Shabbat"],
    "Shavuot": ["Jewish holidays"], "Simchat Torah": ["Jewish holidays"],
    "Singalong / hootenanny": ["Gatherings"], "Song circle": ["Gatherings"], "Sukkot": ["Jewish holidays"],
    "Summer camp": ["Gatherings"], "Thanksgiving": ["Seasons and holidays"], "Tisch": ["Gatherings"],
    "Tu BiShvat": ["Jewish holidays"], "Wedding": ["Life events"], "Worship service": ["Gatherings"],
    "Yom Kippur": ["Jewish holidays"],
  },
  community: {
    "Amish": ["Anabaptist"], "Anabaptist": ["Protestant"], "Anglican/Episcopal": ["Protestant"],
    "Antiochian Orthodox": ["Orthodox"], "Ashkenazi": ["Jewish"], "Baptist": ["Protestant"],
    "Black Church (US)": ["Christian"], "Bobov": ["Hasidic"], "Breslov": ["Hasidic"],
    "Catholic": ["Christian"], "Chabad": ["Hasidic"],
    "Conservative": ["Jewish movements"], "Coptic Orthodox": ["Orthodox"], "Eastern Catholic": ["Catholic"],
    "Ethiopian (Beta Israel)": ["Mizrahi"], "Ethiopian Orthodox": ["Orthodox"],
    "Evangelical": ["Protestant"], "Ger": ["Hasidic"], "Greek Orthodox": ["Orthodox"],
    "Hasidic": ["Ashkenazi"], "Iraqi": ["Mizrahi"], "Jerrahi": ["Sufi"], "Jewish movements": ["Jewish"],
    "Karlin": ["Hasidic"], "Latter-day Saints": ["Christian"], "Lutheran": ["Protestant"],
    "Mennonite": ["Anabaptist"], "Methodist": ["Protestant"], "Missionary Baptist": ["Baptist"],
    "Mizrahi": ["Jewish"], "Modern Orthodox": ["Jewish movements"], "Modzitz": ["Hasidic"],
    "Moravian": ["Protestant"], "Moroccan": ["Mizrahi"], "Neo-Hasidic": ["Jewish"],
    "Orthodox": ["Christian"], "Pentecostal/Charismatic": ["Protestant"], "Persian": ["Mizrahi"],
    "Primitive Baptist": ["Baptist"], "Protestant": ["Christian"], "Quaker": ["Protestant"],
    "Reform": ["Jewish movements"], "Reformed/Presbyterian": ["Protestant"], "Renewal": ["Neo-Hasidic"],
    "Rising Song (Hadar)": ["Neo-Hasidic"], "Roman Catholic": ["Catholic"], "Russian Orthodox": ["Orthodox"],
    "Sephardi": ["Jewish"], "Sufi": ["Muslim"], "Syrian (Aleppo)": ["Mizrahi"], "Vizhnitz": ["Hasidic"],
    "Yemenite": ["Mizrahi"],
  },
};

// The names of one type that the vocabulary holds, each once, without any that is
// a parent or further ancestor of another: a song carries the most specific tag
// only (Soul, not Soul and R&B; Chabad, not Chabad and Jewish).
export function specificTags(type: VocabularyTagType, names: readonly string[]): string[] {
  const allowed = SONG_TAG_VOCABULARY[type];
  const kept = names.filter((n, i) => allowed.includes(n) && names.indexOf(n) === i);
  const ancestors = new Set<string>();
  const climb = (name: string) => {
    for (const parent of TAG_PARENTS[type][name] ?? []) {
      if (ancestors.has(parent)) continue;
      ancestors.add(parent);
      climb(parent);
    }
  };
  kept.forEach(climb);
  return kept.filter((n) => !ancestors.has(n));
}

// The tag a name refers to, by its name or else one of its aliases, ignoring case
// ("Tagalog" finds Filipino, "Scandinavian" finds Nordic).
export function findTagByName<T extends { name: string; aliases?: readonly string[] | null }>(tags: readonly T[], name: string): T | undefined {
  const key = name.trim().toLowerCase();
  return tags.find((t) => t.name.trim().toLowerCase() === key) ?? tags.find((t) => (t.aliases ?? []).some((a) => a.trim().toLowerCase() === key));
}

export function isJewishCommunity(name: string): boolean {
  return name === "Jewish" || (TAG_PARENTS.community[name] ?? []).some(isJewishCommunity);
}

// Jewish songs aren't known by tune names: each melody is a song of its own. A
// song other faiths also sing (The God of Abraham Praise) keeps its hymn tune.
export function usesTuneNames(communities: readonly string[]): boolean {
  return !communities.length || !communities.every(isJewishCommunity);
}
