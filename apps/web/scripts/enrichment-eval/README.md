# Enrichment test

Fills each song in `answer-key.json` from its title alone (and its artist, when it's known by a recording) as if a member had just added it, then scores every factual field right, blank or wrong. Nothing is saved. The headline number is how many fields come out wrong.

```sh
cd apps/web
npx tsx --env-file=.env.local scripts/enrichment-eval.ts --out results.md --raw answers.json
npx tsx --env-file=.env.local scripts/enrichment-eval.ts --rescore answers.json   # re-score for free after changing the key or scorer
```

A full run costs a few dollars, so it never runs in CI. `--limit`, `--kind` and `--no-hints` narrow a run, and `--max-usd` caps what it spends. `--raw` keeps each song's sources as well as its answers, so `--rescore` decides again with the current rules (runs from before enrichment by kind kept the answers only, so they're re-scored as they were).

## The answer key

83 songs across every kind (pop, show, worship, hymns sung to several tunes, carols, spirituals, shanties, children's songs, folk, Jewish songs and liturgy, nigunim, ilahis, songs not in English). Every fact was checked against sources other than the ones enrichment asks, and `sources` records where each came from. Tags follow the catalogue's tagging rules.

- An empty list means the song has none, so anything filled in is wrong.
- An empty year or first line means nobody knows it, so it isn't scored.
- `skip` lists fields the sources disagree on for that song; neither answer counts.
- The first recording year is scored only for songs known by a recording.

When a run's wrong list shows the key is wrong rather than enrichment, fix the key: it improves with use.

## Runs

- [2026-12-01 baseline](baseline-2026-12-01.md): 115 wrong of 633 scored fields, $5.46.
- 2026-12-01 re-score after the tag vocabulary sync: the baseline's wrong tags with the current vocabulary and parents dropped. 88 wrong of 633 (27 fewer): R&B beside Soul, Christian beside Evangelical, Sea song beside Shanty and the like no longer count, and Gospel and Stage & Screen are no longer offered. A fresh run also measures the corrected names the models are now shown (Film & TV, Ilahi, Nordic…).
- [2026-12-01 after the tag vocabulary sync](run-2026-12-01-tag-vocab.md): 92 wrong of 629 scored fields, $5.40. Genres 51 → 33 wrong, communities 22 → 13, forms 19 → 12. Raw answers in [answers-2026-12-01-tag-vocab.json](answers-2026-12-01-tag-vocab.json), for `--rescore`.
- [2026-12-01 enrichment by kind](run-2026-12-01-by-kind.md): 90 wrong of 626 scored fields, $3.06 ($0.037 a song, from $0.065). One Claude call with the rules in a cached system prompt, word lists and fields by kind, notes from Wikipedia when the song has an article. Claude's cache was read for 212k tokens; GPT's for none (a cache key per kind was added after this run). Raw answers with their sources in [answers-2026-12-01-by-kind.json](answers-2026-12-01-by-kind.json): `--rescore` decides again with the current rules.
- 2026-12-01 re-score of the run above after Ben's rule that Film & TV may sit beside Disney & Animation (the key now `accept`s it): 87 wrong.
- **Model test, 2026-12-01** (Ben's hymn rule in the prompt: a hymn sung across churches is Christian). Same code, only the Claude model changed with `--claude-model`; GPT 5.5 is the other model in every run.

  | Claude model | Right | Blank | Wrong | Cost | A song |
  | :- | -: | -: | -: | -: | -: |
  | [Opus 5.5](run-2026-12-01-opus.md) | 404 | 147 | 77 | $3.06 | 3.7¢ |
  | [Sonnet 5.5](run-2026-12-01-sonnet.md) | 357 | 189 | 79 | $1.86 | 2.2¢ |
  | [Haiku 5.5](run-2026-12-01-haiku.md) | 339 | 218 | 69 | $1.28 | 1.5¢ |

  Under the two-source rule a weaker model mostly costs blanks, not wrong answers: Haiku has the fewest wrong fields but 65 fewer right than Opus. GPT is now most of the cost (about $1.2 a run); its prompt cache barely hit even with a cache key (4k–28k of ~140k tokens). Raw answers: answers-2026-12-01-{opus,sonnet,haiku}.json.
- [2026-12-01 Wikidata as a source](run-2026-12-01-wikidata.md): the Opus run above re-scored (free) with Wikidata's writers, dates, languages and genres as one more vote: **410 right, 141 blank, 77 wrong** (from 404 / 147 / 77, the same wrong list). Wikidata had 45 of the 83 songs, but mostly the ones both models already know: folk 6/6, carols 7/8, hymns 8/10, pop 8/12, against Jewish 2/9, nigunim 0/3, ilahis 0/4 and other languages 1/5 (searching in Hebrew, Turkish or Spanish finds no more). The gains are fields only one model was sure of (years written, Bringing in the Sheaves' composer). No paid run: Wikidata isn't shown to the models, so one would ask them the same questions. Raw answers with Wikidata's facts in [answers-2026-12-01-wikidata.json](answers-2026-12-01-wikidata.json).
- [2026-12-01 National Library of Israel as a source](run-2026-12-01-nli.md): the Wikidata re-score above, re-scored (free) with the library's composer credits as one more vote: **411 right, 140 blank, 77 wrong**. The library is asked only about a composer a model names, fairly or very sure, for a song tagged or placed in Jewish or Israeli music, and it confirms that composer when a record of the song itself credits them (Hebrew credits are matched by sound). The gain is Oseh Shalom → Nurit Hirsh, which only Claude named. Shalom Aleichem (Goldfarb) and Adon Olam (Hitman) stay blank: the models didn't name them with enough confidence. Raw answers in [answers-2026-12-01-nli.json](answers-2026-12-01-nli.json). Needs `NLI_API_KEY`.
- [2026-12-02 Ben's community and genre rules](run-2026-12-02-rules.md): the run above re-scored (free) after Ben's survey: **427 right, 140 blank, 77 → 61 wrong**. Modern worship songs, spirituals and hymns sung across churches are Christian; a Jewish song sung across communities is Jewish, with a specific community only for its own song or tune (Eilecha → Carlebach); Folk may sit beside Sacred, Children's Music or Latin on traditional songs, and Pop beside a film or show genre. The prompt now says the same; a paid run would measure that. Raw answers in [answers-2026-12-02-rules.json](answers-2026-12-02-rules.json).
- [2026-12-02 Traditional from two fairly sure models](run-2026-12-02-traditional.md): the run above re-scored (free) after composers take "Traditional" when both models name it alone, each at least fairly sure (the bar for a person's name stays "very sure", since "Traditional" can't be misremembered). Composers 47 → 56 right, 29 → 19 blank, 4 → 5 wrong; lyricists 47 → 52 right with none wrong added. The one new wrong answer is Adon Olam, which the key credits to Uzi Hitman's tune: from its title alone both models call it Traditional.
- 2026-12-02 MusicBrainz writers on their own, and two tag rules tried and dropped (all re-scored free from the rules run). Composers now take MusicBrainz's credits for the song's own recording when no model, fairly or very sure, names others or calls it Traditional, and a band credited as a whole is never a writer. No change here (62 wrong, the same list): every song in the key that MusicBrainz knows, the models know too. It's for small acts' originals: run by hand on 21 catalogue songs with no writers, MusicBrainz agreed with the 6 that have notes naming writers and contradicted none. Dropped: genres from both models only, without GPT's extra picks (55 → 47 right, 16 → 18 wrong); "Hymn" from one model plus a Hymnary match (62 → 63 wrong). Of the 16 wrong genres, 12 are tags both models agree on that the key leaves out (Feliz Navidad Pop + Latin), and the 9 wrong forms are both models' picks too (The Wild Rover a drinking song): questions for the tagging rules or the key, not the decision rules.
- [2026-12-02 Ben's genre and form survey](run-2026-12-02-survey.md): re-scored (free) after his answers: **62 → 55 wrong** (genres 16 → 12, forms 9 → 6). A song both models put in two styles carries both (the key accepts Feliz Navidad's Latin, Our House's Soft Rock, Killing Me Softly's Pop); Folk may sit beside a contemporary song's genre when it's folk in style (Miriam's Song); drinking songs carry the Drinking song form (The Wild Rover); enrichment never picks "Ballad" as a form, as it also means a slow love song; a show or film song that jazz players treat as a standard also gets Jazz (now in the genre prompt, so only a paid run can show it: My Favorite Things and Over the Rainbow still miss it here).
