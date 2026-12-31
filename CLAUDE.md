# Claude Instructions for singjam-connect

singjam-connect is a platform for musicians to find jam partners based on shared repertoire.

These rules are the one development process for everyone working in this repo, people and Claude alike.

## Working rules

- The only repo is `SacredMusicFellowship/singjam-connect`. Never use, read from or push to the old copy on the `bkramarz` account
- **The repo is public.** Anything committed, put in a PR or attached as a screenshot can be seen by anyone
- Show a short plan for anything bigger than a fast-lane change (see Merging), and wait for an OK before starting
- **Stay in scope.** Don't make changes the task didn't ask for. If you notice something else that needs fixing, say so and suggest a follow-up task
- **Never merge a PR.** Open it, keep it green and leave the merge to a person
- **Every PR gets a deep code review before it merges. No exceptions**: this includes docs, fast-lane, stacked and blog post PRs, and dependency updates. See Deep review
- **A code review lists every finding**, minor and pre-existing ones included, each with its severity, not only the important ones
- Every piece of work has a task in the SMF Engineering project in Asana. Read [docs/ASANA.md](docs/ASANA.md) before creating or changing a task
- **Think about security at every step.** Nothing internal goes in anything public (commits, PRs, issues, code, screenshots): no Asana links or long ids (refer to a task by its Task ID, such as `ENG-107`; the engineering lead gives out access), and roles rather than people's names. The Security check enforces what it can (see Automated checks)

## Branching

- Never commit directly to `main`
- All work — including small fixes — must be done in a new branch
- Branch names should follow the pattern: `type/short-description` (e.g. `feat/jam-invite`, `fix/auth-redirect`, `chore/update-deps`)
- Open a pull request to merge into `main`
- **Larger efforts use a feature branch.** Create `feat/<effort>` from `main`. Each task or bug gets its own branch off the feature branch and its own PR back into it. Keep a tracking PR open from the feature branch into `main`, and update its description as each task PR merges
- **Stacked PRs** (a PR based on another PR's branch) are merged into each other with "Create a merge commit", never squash. Squashing makes the PRs stacked on top show the same changes again and causes conflicts
- **The bottom PR of a stack goes into `main` with "Squash and merge"**, once every PR in the stack has had its deep review and the required checks pass, so the whole stack lands on `main` as one commit
- GitHub won't merge a stacked PR on its own: merging one from the top merges every open PR below it at the same moment, `main` included. Merge a stack from the top down by running `git merge --no-ff` of each branch into the branch below it and pushing. GitHub then marks each PR merged

## Commit Messages

Use a hybrid of conventional and descriptive style:
- Prefix with a type: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`
- Follow with a short, plain-English description of what changed and why
- End with the Asana Task ID in brackets when the work has one, in commit messages and PR titles alike
- Example: `feat: add match score to jam card so users can prioritise by compatibility (ENG-42)`

## Code Style

- Use **server components** by default; only use `"use client"` when interactivity is required
- **When a page becomes static, check the header rules in `apps/web/next.config.js`.** A leftover `private, no-store` rule stops Netlify's CDN storing the page, so every visit still runs a function. `apps/web/nextConfigHeaders.test.ts` lists which paths keep `no-store`
- Use **Tailwind CSS** for all styling — no inline styles
- Third-party UI libraries, and any other new dependency, require explicit approval before being added — propose in a PR description or issue first
- Keep solutions simple — do not add features, abstractions, or refactors beyond what was asked
- Do not add comments unless the logic is genuinely non-obvious

## Lists: separate cards or joined rows

Same rule on web and native:
- **Results are separate cards** (gap between them): songs in the Song Library, browse pages and sets, and everything a search returns, including the matching-page rows above the songs
- **Joined rows** (one bordered box with dividers) only for: My Repertoire, where songs are managed in bulk; compact pickers inside a panel or sheet ("Add songs", "Add to set"); and settings-style lists that aren't results (notifications, settings, browse index lists, editor and admin tools)
- **A loading skeleton has the shape of the list it replaces.** For song cards on web use `SongCardSkeleton`

## Punctuation in UI text

Same rules on web, native and in emails:
- **Middle dot ` · `** (spaced) separates independent facts on one line: `3 songs · 2 jams`, a title and its artist (`Jolene · Dolly Parton`), `Words: C. Wesley · Music: Trad. Irish`, `Filters · 2`. A tradition is one phrase, not two facts: `Traditional Jewish`, `Trad. Irish`
- **Em dash ` — `** (spaced) is for a break inside a sentence (`Thanks — a song editor will check it`) and for a name with a subtitle (`Spring Sing — General admission`). A lone `—` marks an empty table cell
- **En dash `–`** is for ranges: no spaces between numbers or letters (`3–20 characters`, `1987–2015`, `A–Z`), spaced between times (`7:00 PM – 9:00 PM`)
- **Hyphen `-`** only inside words and codes (`sign-in`, `Lin-Manuel`). Never as a separator
- **Curly double quotes `“ ”`** around a quoted title or words (`Email for “Weekly digest” is off`, `This setting uses “Kingsfold”`), in UI text and in song notes. **Apostrophes stay straight** (`you'll`, `Brooks'`, `u'ma na'im`)
- **No typed bullets `•`.** Lists use list markup or rows; `••••` only as a password placeholder

## Environment

- **Node 22.13 or newer.** Run `nvm use` to pick up `.nvmrc`
- Web and native share **one copy of React**, declared once at the repo root. Don't add a second copy or pin the apps to different versions. `npm ls react react-dom` shows one of each
- `apps/web/.env.local` and `apps/native/.env` are gitignored: never commit them or print their values. They point at the **production** Supabase project, so when running the app with them, reads are fine but don't change or delete data (the one exception is the song catalogue fixes under Database)
- If a dev server is running in a checkout, don't stop it or run a build there. Use a separate git worktree for checks

## Web / Native Parity

The native app (`apps/native`) is the mobile companion to the web app (`apps/web`). It should look and behave like the mobile web experience, plus native-only capabilities (local data caching, push notifications).

- Before building or changing a native screen, review the mobile web version of the same page and match its behavior and visual hierarchy
- Business rules must live in exactly one place — a web API route, a Supabase RPC, or `packages/core` — never implemented separately in both apps
- When changing a shared flow (RSVPs, invites, notifications, repertoire or set mutations), grep the other app for the same logic and update both sides in the same PR
- Pure helpers (formatting, sorting, search normalization) belong in `packages/core`, with their tests in the package

## Database

- All schema changes **must** include a new migration file in `supabase/migrations/`
- Never modify the schema directly via the Supabase dashboard without a corresponding migration file
- Migration files should be named with an incrementing number prefix: `002_description.sql`
- Every migration that creates a new table **must** include explicit grants — Supabase no longer auto-grants access to the Data API:
  ```sql
  grant select on public.your_table to anon;
  grant select, insert, update, delete on public.your_table to authenticated;
  grant select, insert, update, delete on public.your_table to service_role;
  ```

- Every new table also needs `select public.block_connector_writes('public.your_table');` (migration 274), so connected apps such as ChatGPT and Claude stay read-only. Security-definer functions skip RLS: one that writes, deletes or exposes private data must refuse `public.is_connector_token()`
- Tag changes (add, rename, merge, retire, move in the hierarchy) go in a migration too, never as one-off SQL on prod, and `packages/core/src/utils/songVocabulary.ts` must match: `npm run test:rls` fails when it drifts from the tags table
- Assistant guides (`assistant_guides`, which Ben's chatbots read with `assistant_guide(slug)`) are edited at `/admin/assistant-guides`, never by a migration. The version line, the reference (tags, allowed values, function keys) and the list of changes are generated when the guide is read (migration 286). A key added to `add_song`, `add_recording`, `update_song` or `update_recording` goes in `assistant_payload_keys`
- **Migrations reach production once their PR is approved, its deep review is finished and CI is green, just before it merges.** Netlify deploys the moment a PR merges, so the schema has to be there first
- A migration must work with the code already live: new tables, new nullable columns and new functions are fine. A drop or rename takes two PRs: first stop using it, then remove it
- If a PR is dropped after its migration was applied, the next PR reverses it with a new migration. The production schema only ever changes through migrations
- **A catalogue migration ends with `analyze`** on every table it loads (`songs`, `texts`, `text_titles`, `tunes` and the rest). Without it, Postgres plans queries from row counts taken before the load, and search can take seconds until Postgres refreshes them on its own. After the `analyze`, it ends with `select public.mark_catalogue_changed(null, '<migration file name>');`, which rebuilds the song search index once and logs the batch. Without it, new songs can be missing from the Song Library and suggestions. A big load can start with `set local singjam.catalogue_index_deferred = on;` to skip the per-row index work until that line
- **Song, browse and index pages stay cached until what they show changes, or for a week.** `catalogue_changes` (migration 324) says what changed, and `apps/web/lib/refreshCatalogue.ts` refreshes those pages. Three rules keep them right:
  - A new table that a catalogue page reads needs `catalogue_rows_changed` triggers, as in migration 324, with an RLS test in `catalogueChanges.test.ts`. A new column that no page shows goes in that function's `ignored` list
  - Pages read through `supabaseCatalogue` (`apps/web/lib/supabase/catalogue.ts`), and every read throws when it fails (`dataOrThrow`, `fetchAllRows`). An ignored error is cached as a page with a part missing
  - A save in the app calls `refreshAfterSave` in the browser or `refreshSongPages` on the server, so the editor sees it straight away
- `browse_songs` and `suggest_songs_for_user` read `song_search_index` (migrations 321–322). Triggers keep it current, so never write to it directly. A change to how a song's tags, years or popularity are worked out goes in `refresh_song_search_index`, and a migration that changes what a browse function returns comes with an equivalence check in `supabase/checks/`, like `322_browse_equivalence.sql`
- **Song catalogue clean-up** may fix single songs directly in production: a sourced correction to one song or recording (title, credit, year, link), through `update_song` or `update_recording` where they cover the change, not raw SQL. Log each batch in a comment on its Asana task: the songs changed, what changed and the source for each. Deletions, merges, changes across many songs and tag changes need sign-off before they're made
- `public.jams` uses **column-level** select grants for `anon`/`authenticated` (migration 175) so `full_address` stays private. A migration that adds a column to `jams` must also `grant select (new_col) on public.jams to anon, authenticated;` if clients read it, and clients must never `select('*')` from `jams`. Clients read the address only through `jam_full_address(jam_id)`

## Querying Lists

- Never cap a query that renders a **complete** list with a hardcoded `.limit(n)` — the row count grows and the tail silently disappears. Use `fetchAllRows` from `packages/core`, which pages until the table is exhausted and throws instead of truncating on error
- `.limit(n)` is fine for genuinely bounded things: search results, top-N suggestions, `.limit(1)` existence checks, and batch drains
- Any paged or offset-based query **must** sort on a unique tiebreaker (`.order('title').order('id')`, or `order by … , f.id asc` in SQL). Sorting on a non-unique column alone lets rows shift across page boundaries and get duplicated or skipped
- Never derive a count or an at-capacity check from the length of a capped fetch — query the count directly or fetch unbounded

## Testing

- All new features must include tests before merging
- Focus especially on: auth flows, data mutations, and matching logic
- See [TESTING.md](TESTING.md). Run `npm run e2e:setup` once; everything runs against a local Supabase and fake data
- **Fake data only.** Tests, seeds and screenshots use `packages/test-fixtures`. Never use real members, production data or real service keys in a test, fixture or PR
- A new or changed user-facing flow gets a Playwright spec in `apps/web/e2e/`. Specs that change data use the `freshMember` fixture (or their own jam/event) so browsers can run in parallel
- RLS tests (`packages/test-fixtures/src/rls/`) run their files in parallel against one database, so a test never changes the scenario's members or seeded rows, even briefly. One that needs to change a role, a profile or other shared data creates its own throwaway member or rows and deletes them afterwards
- A new outside service needs an MSW handler in `packages/test-fixtures/src/msw`. Unmocked outside requests fail the tests
- A new main page goes in `apps/web/e2e/support/screens.ts` so it gets page, accessibility and screenshot coverage. Don't add entries to `KNOWN_A11Y`
- After changing a fixture factory or the scenario, run `npm run seed:write -w @singjam/test-fixtures` and commit the regenerated seed
- Native Maestro flows (`npm run e2e:native`) don't run in CI, since they need a Mac. Put their results in the PR description
- Before opening a PR, run the unit tests for what you touched. CI runs the full Playwright suite on every PR, so run locally only as much e2e as the change needs:
  - **Trivial** (copy, Tailwind classes, moving existing JSX, a one-line prop pass-through): no local e2e
  - **Contained** (a change inside one flow or page): only the matching spec(s) plus smoke, e.g. `npx playwright test rsvp.spec.ts smoke.spec.ts` from `apps/web`
  - **Broad or risky** (shared components used across pages, auth, permissions, migrations or RPCs, data mutations that cross flows, routing, shared web + native flows): full `npm run e2e`

## Automated checks

`.github/workflows/checks.yml` runs on every PR and push to `main`: `scripts/check-repo-rules.mjs` (no test files or helpers in `apps/web/netlify/functions`, explicit grants for every new table from migration 201 on, `block_connector_writes` for every new table from 275 on, unique migration numbers, no `select('*')` from `jams`, every page that reads the session on the server inside the middleware matcher, no secret other than `GITHUB_TOKEN` in any `.github/workflows` file, the newest `song_cards` still reusing its query plan, no new policy that hides rows in a table it reads, and the cost rules below) and the web + core unit tests. When a rule bites us, add it to that script.

**Cost checks** keep pages cached and database reads low (ENG-284):
- `check-repo-rules.mjs` fails on: `revalidatePath("/", "layout")`; a middleware matcher that isn't a list of named paths, or that lists a catalogue page; a catalogue page without `export const revalidate = 604800` (a week), or one that reads `searchParams`, cookies or headers on the server; a `<Link>` without `prefetch={false}` in a menu, in a list, to a song, member, jam, set or browse page, or to an address kept in a variable; a migration from 315 on that changes catalogue rows without ending in `mark_catalogue_changed`; and a new file that writes to a catalogue table directly. Its `WRITES_DIRECTLY` list only gets shorter. `scripts/check-repo-rules.test.mjs` makes each of these mistakes and checks that the script catches it
- `apps/web/lib/queryBudgets.test.tsx` limits the database reads one build of each catalogue page makes. Over the limit, first look for a read that repeats or can join another. Raise the limit only when the page needs the read, and say why in the PR
- `apps/web/e2e/page-cache.spec.ts` opens a page of each kind in the sitemap and fails when a second visit isn't served from the cache. It needs the production build, so run it locally with `E2E_PROD=1`

`.github/workflows/security.yml` runs `scripts/check-security.mjs` on every PR (again when its title or description is edited) and every push to `main`. Because the repo is public, it fails when anything internal would be published: in any tracked file or its name, the PR title, the PR description, a commit message, or a line or file name a commit adds, even if a later commit removes it (it stays in public history). It starts with Asana links and ids. When something else turns up that shouldn't be public, add a rule to its `RULES` list. The same job runs the script's tests (`node --test scripts/*.test.mjs`; not in `package.json`, since changing that file starts a paid deploy).

`.github/workflows/ci.yml` type-checks both apps, runs the RLS tests against a local Supabase, and runs the Playwright suite split across four parallel jobs; its "E2E result" job sums up the RLS and Playwright jobs. `.github/workflows/rerun-cancelled.yml` reruns a CI run's cancelled jobs once.

## Deep review

Every PR gets one, before it merges and before any migration in it reaches production:

1. **Open the PR, then run the review** in Claude Code: `/code-review xhigh <PR number> --include-nits --include-pre-existing`. The PR's author runs it. If they can't, or a bot opened the PR, the person merging does
2. **Deal with every finding**: fix it, give it a task, or close it with a reason if it's wrong. Only the engineering lead can accept a real problem without a fix or a task
3. **Review what changed afterwards**, fixes and conflicts resolved by hand included. This covers only the new changes, and it's finished when it finds nothing that needs a code change. Merging or rebasing without conflicts doesn't need another review
4. **Record it in the PR description** (see Pull Requests)

- **A feature branch's tracking PR is reviewed too**, for what no task PR's review saw: conflicts resolved by hand, commits made straight on the feature branch, and how the parts work together
- **Never post findings on GitHub** (`--comment` or `--post`), since the repo is public. Take a security problem that isn't fixed yet to the engineering lead

## Merging

Nothing merges without its deep review. `main` also requires four checks through the "Require quick checks on main" ruleset, and GitHub won't merge until they pass. Org admins can bypass the checks in an emergency, but not the review. CodeQL isn't required. Netlify deploys as soon as a PR merges.
- **"Type check and unit tests"** and **"Unit tests (web + core)"**: about 2 minutes
- **"Security"**: about 15 seconds. Fails when anything internal would go public (see Automated checks), and runs again when a PR's title or description is edited. A PR opened before it existed needs a new push, or an update from `main`, before it runs
- **"E2E result"**: passes once the RLS tests and all four Playwright shards have passed, or were skipped on purpose (below). A failed or cancelled shard fails it. A cancelled shard, usually one that hit its time limit, is rerun once automatically; if it fails again, rerun the failed jobs by hand

**Deploys cost money; pushes don't.** Netlify builds only `main` (PR previews are off), so pushing to a PR or feature branch builds nothing. A merge into `main` is a paid production deploy when it changes `apps/web`, `packages`, the root `package.json` or `package-lock.json`, or `netlify.toml` (tests don't count; `ignore` in `netlify.toml` has the exact list), so batch those merges. Other merges, such as docs, migrations and repo scripts, don't deploy.

Which PRs skip Playwright:
- **Docs or the native app only** (Markdown, `docs/`, `LICENSE`, `apps/native/`): CI skips the RLS tests and Playwright by itself
- **The `no-e2e` label** skips Playwright but never the RLS tests. Use it only for:
  - **Trivial** changes, as defined under Testing
  - **Data-only migrations**: rows inserted, updated or deleted, with no change to a table, column, policy, grant or function
  - Repo scripts and tooling the web app doesn't run
- Anything **Contained** or **Broad or risky** (as defined under Testing) waits for Playwright, with no label
- Adding or removing the label restarts CI on the PR. `main` always runs everything, so if Playwright fails there after a `no-e2e` PR, fix forward

### Fast lane

A trivial change that doesn't change how the app works skips the plan and the long PR description, but never the deep review. It qualifies only when all of these are true:
- It's copy, spelling or Tailwind class names, and nothing else
- It's **Trivial** as defined under Testing
- It touches `apps/web` or `packages/core` only, with no migration, data change or new dependency

Anything else, including a small bug fix, follows the full process. If a fast-lane change turns out to need more partway through, stop, say so and switch to the full process.

1. Create one Asana task per fix and move it to Doing
2. Branch (`fix/` or `chore/`) off the top of the open fast-lane stack, or off `main` if there's no stack yet
3. Run the unit tests for what you touched and confirm `npm run build` passes
4. Open the PR against the branch below it, add the `no-e2e` label, assign the person who asked for the change and request their review. Move the task to In Review
5. Description: **What changed** (with the Asana Task ID, never a link), **Why**, **Verification steps**, **Build check**, **Deep review**, and **Screenshots** for visible changes
6. Run the deep review, deal with its findings and update the description
7. To ship the batch, once every PR in it has had its deep review, a person merges the stack from the top down with "Create a merge commit", then merges the bottom PR into `main` with "Squash and merge" once its required checks pass. That last merge is the batch's one production deploy
8. After the deploy, check that it succeeded and each fix is live, then comment on and close each Asana task

## Pull Requests

Every PR must include (fast-lane PRs use the shorter list under Merging):
- **What changed** — a clear summary of the changes, with the Asana Task ID (`ENG-107`), never a link
- **Why** — the motivation or context behind the change
- **Before / After** — the state before the change and after it
- **Comparison with web** — for native work, how the mobile web version behaves
- **Screenshots** — before/after visuals for any UI changes, taken with `npm run e2e:screenshots` (web) or `npm run e2e:native` (iOS and Android, both for native changes) and published with `npm run pr-assets:publish`, which prints links for the description. Fake data only. Never commit `pr-assets/` (it's gitignored)
- **Tests** — what was added and how to run it
- **Verification steps** — numbered steps a reviewer can follow to test the change locally
- **Build check** — confirm `npm run build` passes locally before opening the PR
- **Deep review** — the last commit that was reviewed, and that every finding is fixed, has a task or was closed, with the reason. Until then, write "Not done yet". On a bot's PR, put this in a comment, since the bot can rewrite its description. Never describe a security problem that isn't fixed yet
- **Privacy policy** — if the change sends member data to a new outside service, adds a connector or integration, collects new data, shows data more publicly, keeps it longer or uses it for a new purpose, update `apps/web/app/privacy/page.tsx` (and its "Last updated" date) in the same PR and say so in the description

Keep the description current: when the PR changes (a rebase, a fix, new results), update it and the verification steps to match. Assign the PR to the person who asked for the work and request their review.
