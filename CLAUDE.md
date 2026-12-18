# Claude Instructions for singjam-connect

singjam-connect is a platform for musicians to find jam partners based on shared repertoire.

## Branching

- Never commit directly to `main`
- All work — including small fixes — must be done in a new branch
- Branch names should follow the pattern: `type/short-description` (e.g. `feat/jam-invite`, `fix/auth-redirect`, `chore/update-deps`)
- Open a pull request to merge into `main`

## Commit Messages

Use a hybrid of conventional and descriptive style:
- Prefix with a type: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`
- Follow with a short, plain-English description of what changed and why
- Example: `feat: add match score to jam card so users can prioritise by compatibility`

## Code Style

- Use **server components** by default; only use `"use client"` when interactivity is required
- Use **Tailwind CSS** for all styling — no inline styles
- Third-party UI libraries require explicit approval before being added — propose in a PR description or issue first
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
- A new outside service needs an MSW handler in `packages/test-fixtures/src/msw`. Unmocked outside requests fail the tests
- A new main page goes in `apps/web/e2e/support/screens.ts` so it gets page, accessibility and screenshot coverage. Don't add entries to `KNOWN_A11Y`
- After changing a fixture factory or the scenario, run `npm run seed:write -w @singjam/test-fixtures` and commit the regenerated seed
- Before opening a PR, run the unit tests for what you touched. CI runs the full Playwright suite on every PR, so run locally only as much e2e as the change needs:
  - **Trivial** (copy, Tailwind classes, moving existing JSX, a one-line prop pass-through): no local e2e
  - **Contained** (a change inside one flow or page): only the matching spec(s) plus smoke, e.g. `npx playwright test rsvp.spec.ts smoke.spec.ts` from `apps/web`
  - **Broad or risky** (shared components used across pages, auth, permissions, migrations or RPCs, data mutations that cross flows, routing, shared web + native flows): full `npm run e2e`

## Automated checks

`.github/workflows/checks.yml` runs on every PR and push to `main`: `scripts/check-repo-rules.mjs` (no test files or helpers in `apps/web/netlify/functions`, explicit grants for every new table from migration 201 on, `block_connector_writes` for every new table from 275 on, unique migration numbers, no `select('*')` from `jams`, no secret other than `GITHUB_TOKEN` in any `.github/workflows` file) and the web + core unit tests. When a rule bites us, add it to that script.

`.github/workflows/ci.yml` type-checks both apps, runs the RLS tests against a local Supabase, and runs the Playwright suite split across four parallel jobs; its "E2E result" job sums up the RLS and Playwright jobs. `.github/workflows/rerun-cancelled.yml` reruns a CI run's cancelled jobs once.

## Merging

`main` requires three checks through the "Require quick checks on main" ruleset, and GitHub won't merge until they pass. Org admins can bypass it in an emergency. CodeQL isn't required. Netlify deploys as soon as a PR merges.
- **"Type check and unit tests"** and **"Unit tests (web + core)"**: about 2 minutes
- **"E2E result"**: passes once the RLS tests and all four Playwright shards have passed, or were skipped on purpose (below). A failed or cancelled shard fails it. A cancelled shard, usually one that hit its time limit, is rerun once automatically; if it fails again, rerun the failed jobs by hand

Which PRs skip Playwright:
- **Docs or the native app only** (Markdown, `docs/`, `LICENSE`, `apps/native/`): CI skips the RLS tests and Playwright by itself
- **The `no-e2e` label** skips Playwright but never the RLS tests. Use it only for:
  - **Trivial** changes, as defined under Testing
  - **Data-only migrations**: rows inserted, updated or deleted, with no change to a table, column, policy, grant or function
  - Repo scripts and tooling the web app doesn't run
- Anything **Contained** or **Broad or risky** (as defined under Testing) waits for Playwright, with no label
- Adding or removing the label restarts CI on the PR. `main` always runs everything, so if Playwright fails there after a `no-e2e` PR, fix forward

## Pull Requests

Every PR must include:
- **What changed** — a clear summary of the changes
- **Why** — the motivation or context behind the change
- **Screenshots** — before/after visuals for any UI changes, taken with `npm run e2e:screenshots` and published with `npm run pr-assets:publish`, which prints links for the description. Fake data only. Never commit `pr-assets/` (it's gitignored)
- **Verification steps** — how to manually test or confirm the change works
- **Build check** — confirm `npm run build` passes locally before opening the PR
- **Privacy policy** — if the change sends member data to a new outside service, adds a connector or integration, collects new data, shows data more publicly, keeps it longer or uses it for a new purpose, update `apps/web/app/privacy/page.tsx` (and its "Last updated" date) in the same PR and say so in the description
