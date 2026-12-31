// Repo rules that have bitten us, checked on every PR (see CLAUDE.md).
// No dependencies; run with `node scripts/check-repo-rules.mjs`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const failures = [];
const fail = (file, rule) => failures.push(`${relative(root, file)}: ${rule}`);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".next", ".next-e2e", ".next-e2e-prod", ".expo", "dist", "build", ".git", "ios", "android"].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// 1. Netlify treats every file in netlify/functions as a function; a test file
//    there fails the production deploy (2026-11-05).
const functionsDir = join(root, "apps/web/netlify/functions");
for (const name of readdirSync(functionsDir)) {
  if (!/^[A-Za-z0-9_-]+\.(ts|js|mjs)$/.test(name)) fail(join(functionsDir, name), "not a valid Netlify function name (keep tests and helpers outside netlify/functions)");
}

// 2. Every new table needs explicit grants: Supabase no longer auto-grants
//    access to the Data API. Checked from migration 201 on (older ones predate the rule).
const migrationsDir = join(root, "supabase/migrations");
const migrations = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
const seen = new Map();
for (const file of migrations) {
  const num = parseInt(file, 10);
  if (!Number.isFinite(num)) { fail(join(migrationsDir, file), "migration name must start with its number"); continue; }
  if (num >= 201 && seen.has(num)) fail(join(migrationsDir, file), `migration number ${num} is already used by ${seen.get(num)}`);
  seen.set(num, file);
  if (num < 201) continue;
  const sql = readFileSync(join(migrationsDir, file), "utf8").replace(/--.*$/gm, "");
  for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?(\w+)"?/gi)) {
    const table = m[1];
    for (const role of ["anon", "authenticated", "service_role"]) {
      const granted = new RegExp(`grant\\s+[^;]*\\bon\\s+(?:table\\s+)?(?:public\\.)?"?${table}"?\\s+to\\s+[^;]*\\b${role}\\b`, "i").test(sql);
      if (!granted) fail(join(migrationsDir, file), `table ${table} has no explicit grant to ${role}`);
    }
    // 7. Connected apps (ChatGPT, Claude) hold member sessions; migration 274 made them
    //    read-only on every table, and each new table must opt in the same way.
    const blocked = new RegExp(`block_connector_writes\\(\\s*'(?:public\\.)?"?${table}"?'`, "i").test(sql);
    if (num >= 275 && !blocked) fail(join(migrationsDir, file), `table ${table} needs select public.block_connector_writes('public.${table}')`);
  }
}

// 3. jams uses column-level grants so full_address stays private: clients must
//    never select * from it.
for (const file of walk(join(root, "apps"))) {
  if (!/\.(ts|tsx|js|mjs)$/.test(file) || /\.test\./.test(file)) continue;
  const src = readFileSync(file, "utf8");
  if (/from\(\s*["'`]jams["'`]\s*\)\s*\.select\(\s*(["'`]\s*\*\s*["'`])?\s*\)/.test(src)) fail(file, 'selects * from jams (column grants hide full_address; list the columns)');
}

// 4. CI runs on fork PRs and costs nothing because it needs no paid service:
//    workflows may use only GITHUB_TOKEN, never a Netlify, Supabase or other secret.
const workflowsDir = join(root, ".github/workflows");
for (const name of readdirSync(workflowsDir).filter((f) => /\.ya?ml$/.test(f))) {
  const yml = readFileSync(join(workflowsDir, name), "utf8").replace(/#.*$/gm, "");
  for (const m of yml.matchAll(/\bsecrets\s*(?:\.\s*([A-Za-z0-9_]+)|\[\s*['"]([^'"]+)['"]\s*\]|\b)/g)) {
    const secret = m[1] ?? m[2];
    if (secret !== "GITHUB_TOKEN") fail(join(workflowsDir, name), `uses secret ${secret ?? "(all secrets)"} (CI may only use GITHUB_TOKEN)`);
  }
}

// 5. Email a member can switch off goes through lib/memberEmail.ts, which checks
//    their notification settings and adds the unsubscribe link. Only these files
//    may send through Resend directly: the helpers themselves, plus emails that
//    always go (receipts, tickets, jam changes, welcome, leader tickets), invites to
//    people without an account, and staff alerts.
const DIRECT_EMAIL_SENDERS = new Set([
  "apps/web/lib/resend.ts",
  "apps/web/lib/sendBulkEmail.ts",
  "apps/web/lib/memberEmail.ts",
  "apps/web/lib/emailOutbox.ts",
  "apps/web/lib/ticketFulfilment.ts",
  "apps/web/lib/ticketSweep.ts",
  "apps/web/lib/jamRsvp.ts",
  "apps/web/lib/jamLeaders.ts",
  "apps/web/lib/sendJamReminders.ts",
  "apps/web/lib/activecampaign.ts",
  "apps/web/lib/enrichmentDb.ts",
  "apps/web/lib/eventAttendance.ts",
  "apps/web/app/api/feedback/route.ts",
  "apps/web/app/api/sets/[id]/playlists/spotify/route.ts",
  "apps/web/app/api/sets/[id]/invite/route.ts",
  "apps/web/app/api/jam/confirm/route.ts",
  "apps/web/app/api/jam/[id]/route.ts",
  "apps/web/lib/jamAnswers.ts",
  "apps/web/app/api/jam/[id]/message/route.ts",
  "apps/web/app/api/jam/[id]/invite/route.ts",
  "apps/web/app/api/jam/[id]/invite/nudge/route.ts",
  "apps/web/netlify/functions/db-memory-report.ts",
]);
for (const file of walk(join(root, "apps/web"))) {
  if (!/\.(ts|tsx|js|mjs)$/.test(file) || /\.test\./.test(file)) continue;
  if (DIRECT_EMAIL_SENDERS.has(relative(root, file))) continue;
  const src = readFileSync(file, "utf8");
  if (/\.(emails|batch)\.send\(|\bsendBulkEmail\(/.test(src)) fail(file, "sends email directly (use sendMemberEmail / prepareMemberEmails from lib/memberEmail.ts, or add the file to DIRECT_EMAIL_SENDERS if the email must always go)");
}

// 6. A route signs the native app in from its bearer token only through appBearer
//    (lib/supabase/bearer.ts), which refuses tokens Supabase issued to an OAuth
//    client such as ChatGPT or Claude. Reading the header directly let a connector
//    token reach every route, account deletion included (2026-12-03).
for (const file of walk(join(root, "apps/web"))) {
  if (!/\.(ts|tsx|js|mjs)$/.test(file) || /\.test\./.test(file)) continue;
  if (relative(root, file) === "apps/web/lib/supabase/bearer.ts") continue;
  const src = readFileSync(file, "utf8");
  if (/headers\.get\(\s*["'`]authorization["'`]\s*\)/i.test(src)) fail(file, "reads the Authorization header directly (use appBearer from lib/supabase/bearer.ts)");
}

// 8. The middleware runs only on the paths in its matcher (ENG-284). A page that reads
//    the session on the server needs it there: a server component can't save the
//    refreshed cookie, so an expired token is swapped, never saved, and the member
//    is signed out. Fails when a page, layout or server action under app/ reads the
//    session (through the server Supabase helpers or its own server client, directly
//    or through other files) outside the matcher.
//    Route handlers save their own cookies, and api/ is left out on purpose.
{
  const web = join(root, "apps/web");
  const SESSION_HELPERS = new Set(["lib/supabase/server.ts", "lib/supabase/cached.ts"].map((f) => join(web, f)));
  const middlewareSrc = readFileSync(join(web, "middleware.ts"), "utf8");
  const matcherBlock = middlewareSrc.match(/matcher:\s*\[([\s\S]*?)\]/)?.[1] ?? "";
  const prefixes = [...matcherBlock.matchAll(/["'`](\/[^"'`]*)["'`]/g)].map((m) => m[1].replace(/\/:path\*$/, ""));
  if (!prefixes.length) fail(join(web, "middleware.ts"), "could not read the middleware matcher");

  const resolveImport = (from, spec) => {
    let base;
    if (spec.startsWith("@/")) base = join(web, spec.slice(2));
    else if (spec.startsWith(".")) base = join(from, "..", spec);
    else return null;
    for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
      try { if (statSync(base + ext).isFile()) return base + ext; } catch {}
    }
    return null;
  };
  // Server files that read the session: the shared helpers, any file that builds its
  // own client from @supabase/ssr and next/headers, and everything that imports one of
  // those (searched backwards over the import graph, so import cycles can't hide one).
  const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^"'`;]*?\sfrom\s+)?["'`]([^"'`]+)["'`]|import\(\s*["'`]([^"'`]+)["'`]\s*\)/g;
  const importedBy = new Map();
  const readsSession = new Set(SESSION_HELPERS);
  for (const file of walk(web)) {
    if (!/\.(ts|tsx)$/.test(file) || /\.test\./.test(file) || file.includes(`${web}/e2e/`)) continue;
    const src = readFileSync(file, "utf8");
    if (/^\s*["']use client["']/.test(src)) continue;
    if (/from\s+["']@supabase\/ssr["']/.test(src) && /from\s+["']next\/headers["']/.test(src)) readsSession.add(file);
    for (const m of src.matchAll(IMPORT)) {
      const dep = resolveImport(file, m[1] ?? m[2]);
      if (dep) importedBy.set(dep, [...(importedBy.get(dep) ?? []), file]);
    }
  }
  const queue = [...readsSession];
  while (queue.length) {
    for (const importer of importedBy.get(queue.pop()) ?? []) {
      if (!readsSession.has(importer)) { readsSession.add(importer); queue.push(importer); }
    }
  }

  const appDir = join(web, "app");
  for (const file of walk(appDir)) {
    const rel = relative(appDir, file);
    if (rel.startsWith("api/") || /\.test\./.test(file)) continue;
    if (!/(^|\/)(page|layout|template|actions)\.tsx?$/.test(rel) && !/^\s*["']use server["']/.test(readFileSync(file, "utf8"))) continue;
    if (!readsSession.has(file)) continue;
    const route = "/" + rel.split("/").slice(0, -1).filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith("@")).map((s) => s.replace(/^(\(\.{1,3}\))+/, "")).join("/");
    const covered = prefixes.some((p) => route === p || route.startsWith(`${p}/`));
    if (!covered) fail(file, `reads the session on the server at ${route}, which the middleware matcher doesn't cover (add it to the matcher in apps/web/middleware.ts)`);
  }
}

// 9. song_cards reuses its query plan, which only helps when it also runs as its owner
//    (migration 323). Each new version is copied from an older one, so a copy made from
//    before 323 would bring the slow planning back with every test green.
{
  const defines = (file) => readFileSync(join(migrationsDir, file), "utf8").replace(/--.*$/gm, "")
    .match(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?song_cards\s*\([\s\S]*?\bas\s+(\$\w*\$)[\s\S]*?\1/gi)?.at(-1);
  const newest = [...migrations].sort((a, b) => parseInt(b, 10) - parseInt(a, 10)).find(defines);
  const definition = newest && defines(newest);
  if (!definition) failures.push("supabase/migrations: could not find song_cards");
  else if (!/security\s+definer/i.test(definition) || !/set\s+plan_cache_mode\s*(?:to|=)/i.test(definition) || !/force_generic_plan/i.test(definition)) {
    // "set plan_cache_mode" in the header is what ends the reuse when the function returns.
    fail(join(migrationsDir, newest), "song_cards must stay security definer, keep set plan_cache_mode in its header and reuse its plan for short lists (copy it from migration 323 or later)");
  }

  // It skips row-level security, so every table it reads must stay public.
  const tables = "songs|people|artists|productions|song_composers|song_lyricists|song_productions|song_recording_artists|song_sources|texts|text_sources|prayers|tunes|tags|song_tags|tag_relations|tune_credits|tune_tags";
  const policy = new RegExp(`(create|alter)\\s+policy\\s+(?:"[^"]*"|\\w+)\\s+on\\s+(?:public\\.)?"?(${tables})"?(?=[\\s;])([^;]*);`, "gi");
  for (const file of migrations.filter((f) => parseInt(f, 10) >= 323)) {
    const sql = readFileSync(join(migrationsDir, file), "utf8").replace(/--.*$/gm, "");
    for (const [, verb, table, rest] of sql.matchAll(policy)) {
      const writesOnly = /\bfor\s+(insert|update|delete)\b/i.test(rest);
      const hides = /\busing\s*\(/i.test(rest) && !/\busing\s*\(\s*true\s*\)/i.test(rest);
      if (hides && !writesOnly) fail(join(migrationsDir, file), `${verb.toLowerCase()} policy on ${table} can hide rows, but song_cards shows them to everyone (make song_cards filter them, then allow the policy here)`);
    }
  }
}

const CATALOGUE_KINDS = "artists|browse|communities|cultures|forms|genres|languages|modes|occasions|people|prayers|rhythms|scripture|shows|songs|texts|themes|tunes";

// 10. The middleware runs a function on every request it matches, so it lists the paths that
//    need it. A pattern that matches everything, or a catalogue page, would run it on page views
//    the cache answers for free (ENG-284).
{
  const file = join(root, "apps/web/middleware.ts");
  const matcher = readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, "").match(/matcher:\s*([\s\S]*?)\s*,?\s*\};/)?.[1] ?? "";
  const paths = matcher.startsWith("[") ? [...matcher.matchAll(/(["'`])(.*?)\1/g)].map((m) => m[2]) : [];
  if (!paths.length) fail(file, "the middleware matcher must be a list of paths");
  for (const p of paths) {
    if (!/^(\/[a-z0-9-]+)+(\/:path\*)?$/.test(p)) fail(file, `the middleware matcher must name each path, like "/jam/:path*", not a pattern such as "${p}"`);
    else if (new RegExp(`^/(${CATALOGUE_KINDS})(/|$)`).test(p)) fail(file, `the middleware matcher can't list "${p}": catalogue pages come from the cache, so read the session in the browser instead`);
  }
}

const webDir = join(root, "apps/web");
const webSources = ["app", "components", "hooks", "lib", "netlify"].flatMap((d) => walk(join(webDir, d)))
  .filter((f) => /\.(ts|tsx|js|mjs)$/.test(f) && !/\.test\./.test(f))
  .map((file) => ({ file, rel: relative(webDir, file), src: readFileSync(file, "utf8") }));
const lineOf = (src, index) => src.slice(0, index).split("\n").length;

// 11. Refreshing "/" as a layout throws away every cached page on the site at once, and each is
//     paid for again on its next visit. Refresh what changed (lib/refreshCatalogue.ts).
for (const { file, src } of webSources) {
  if (/revalidatePath\(\s*(["'`])\/\1\s*,\s*(["'`])layout\2/.test(src)) fail(file, 'revalidatePath("/", "layout") refreshes every page; refresh only what changed (lib/refreshCatalogue.ts)');
}

// 12. Catalogue pages stay cached until their content changes, or for a week (which also catches a
//     refresh that failed). A shorter time, or reading the request (searchParams, cookies, headers),
//     makes the server build them again and again.
//     apps/web/lib/queryBudgets.test.tsx checks their reads carry cache tags.
{
  const CATALOGUE_ROUTES = new RegExp(`^app/(${CATALOGUE_KINDS})/(.*/)?page\\.tsx$`);
  for (const { file, rel, src } of webSources) {
    const usesCatalogue = /^app\/.*page\.tsx$/.test(rel) && /@\/(lib\/supabase\/catalogue|lib\/browse|components\/browse\/(BrowsePage|IndexPage))["']/.test(src);
    if (!CATALOGUE_ROUTES.test(rel) && !usesCatalogue) continue;
    const code = src.replace(/^\s*\/\/.*$/gm, "");
    if (!/^export const revalidate = 604800;/m.test(code)) fail(file, "a catalogue page needs `export const revalidate = 604800`: it stays cached until its content changes, or for a week");
    if (/^export const (dynamic|fetchCache)\b/m.test(code)) fail(file, "a catalogue page can't set `dynamic` or `fetchCache`, which stop it being cached");
    if (/\bsearchParams\b|\b(cookies|headers|connection)\(\)/.test(code)) fail(file, "a catalogue page can't read searchParams, cookies or headers on the server, which stops it being cached (read the address in the browser: hooks/useSongListQuery.ts)");
  }
}

// 13. Next.js loads a page in advance for every <Link> on screen. In menus, in lists, and in links
//     to a song, member, jam, set or browse page, that builds pages nobody opens, so those links say
//     prefetch={false}. So do links whose address is in a variable, since it could be any of these.
{
  const MENUS = /^(app\/layout|components\/([A-Za-z]*Nav[A-Za-z]*|MobileHeaderProfile|NotificationBell))\.tsx$/;
  const PUBLIC_PAGE = new RegExp(`^/(?:(?:${CATALOGUE_KINDS})/\\$\\{|(?:u|jam|set|profile)/\\$\\{[^}]*\\}(?:$|[?#]))`);
  // Whether an href={...} can lead to one of those pages.
  const leadsToPublicPage = (address) => {
    const paths = [...address.matchAll(/["'`](\/[^"'`]*)/g)].map((m) => m[1]);
    const code = address.replace(/`[^`]*`|"[^"]*"|'[^']*'/g, "");
    return !paths.length || paths.some((p) => PUBLIC_PAGE.test(p)) || /\b(?:browse|jam|set)Path\w*\(/.test(code);
  };
  // Where the brackets opened just before `from` close.
  const closing = (src, from, open, close) => {
    let depth = 1, i = from;
    for (; i < src.length && depth; i++) depth += (src[i] === open) - (src[i] === close);
    return i;
  };
  for (const { file, rel, src } of webSources) {
    if (!rel.endsWith(".tsx")) continue;
    const lists = [...src.matchAll(/\.map\(/g)].map((m) => [m.index, closing(src, m.index + m[0].length, "(", ")")]);
    for (const m of src.matchAll(/<Link(?=\s)/g)) {
      let end = m.index;
      for (let depth = 0; end < src.length && !(src[end] === ">" && !depth); end++) depth += (src[end] === "{") - (src[end] === "}");
      const tag = src.slice(m.index, end);
      if (tag.includes("prefetch={false}")) continue;
      const at = tag.indexOf("href={") + "href={".length;
      const address = tag.includes("href={") ? tag.slice(at, closing(tag, at, "{", "}") - 1) : null;
      if (MENUS.test(rel) || (address !== null && leadsToPublicPage(address)) || lists.some(([from, to]) => from < m.index && m.index < to)) {
        fail(file, `line ${lineOf(src, m.index)}: this <Link> needs prefetch={false}, so showing it doesn't build a page nobody opened`);
      }
    }
  }
}

const CATALOGUE_TABLES = "songs|song_(?:tags|composers|lyricists|recording_artists|productions|alternate_titles|sources)|texts|text_(?:tags|titles|credits|sources|versions)|tunes|tune_(?:tags|credits)|people|artists|artist_members|productions|prayers|tags|tag_relations";

// 14. A migration that changes catalogue rows ends by marking the catalogue as changed. Without
//     it the search index and the cached pages keep the old content (migrations 321, 324).
//     Checked from 315 on: older ones predate the rule.
for (const name of migrations) {
  if (!(parseInt(name, 10) >= 315)) continue;
  const file = join(migrationsDir, name);
  // What runs when the migration does: function bodies don't, `do` blocks do.
  const sql = readFileSync(file, "utf8").replace(/--.*$/gm, "")
    .replace(/(\bdo\s+)?\$(\w*)\$[\s\S]*?\$\2\$/gi, (body, runs) => (runs ? body : "''"));
  const last = (pattern) => Math.max(-1, ...[...sql.matchAll(pattern)].map((m) => m.index));
  const change = last(new RegExp(`\\b(?:insert\\s+into|update|delete\\s+from|merge\\s+into)\\s+(?:only\\s+)?(?:public\\.)?(?:${CATALOGUE_TABLES})\\b`, "gi"));
  if (change > last(/\bmark_catalogue_changed\s*\(/gi)) {
    fail(file, `changes catalogue rows, so it must end with select public.mark_catalogue_changed(null, '${name}'); (migration 321)`);
  }
}

// 15. The apps change the catalogue through database functions, which check the change and log it
//     so cached pages refresh. These files still write to its tables directly; ENG-290 moves them
//     one by one. Take a file off the list when it stops, and don't add any.
{
  const WRITES_DIRECTLY = new Set([
    "apps/web/app/admin/songs/AdminSongsTable.tsx",
    "apps/web/app/admin/songs/DeleteSongButton.tsx",
    "apps/web/app/admin/songs/[id]/SongEditor.tsx",
    "apps/web/app/api/songs/[id]/enrich/route.ts",
    "apps/web/app/api/songs/[id]/media/route.ts",
    "apps/web/app/api/songs/submit/route.ts",
    "apps/web/components/catalog/ArtistEditor.tsx",
    "apps/web/components/catalog/CreateCatalogRow.tsx",
    "apps/web/components/catalog/PrayerEditor.tsx",
    "apps/web/components/catalog/TextEditor.tsx",
    "apps/web/components/catalog/TuneEditor.tsx",
    "apps/web/components/catalog/catalogWrites.ts",
    "apps/web/lib/chordCharts.ts",
    "apps/web/lib/enrichmentDb.ts",
    "apps/web/lib/enrichmentRecordings.ts",
    "apps/web/lib/firstLineSearch.ts",
    "apps/web/lib/songEnrichment.ts",
    "apps/web/lib/songLookup.ts",
    "apps/web/lib/youtubeBackfill.ts",
  ]);
  // A table named in a variable counts too, since it could be any of them.
  const write = new RegExp(`\\.from\\(\\s*(?:["'\`](?:${CATALOGUE_TABLES})["'\`]|[A-Za-z_$][\\w$.]*)\\s*\\)\\s*\\.(?:insert|update|upsert|delete)\\(`);
  const sources = [join(root, "apps"), join(root, "packages")].flatMap((d) => walk(d)).map((f) => ({ file: f, rel: relative(root, f) }))
    .filter(({ rel }) => /\.(ts|tsx|js|mjs)$/.test(rel) && !/\.test\.|\/e2e\/|^packages\/test-fixtures\//.test(rel));
  for (const { file, rel } of sources) {
    const writes = write.test(readFileSync(file, "utf8"));
    if (writes && !WRITES_DIRECTLY.has(rel)) fail(file, "writes to a catalogue table directly; use a database function such as update_song (ENG-290)");
    if (!writes && WRITES_DIRECTLY.has(rel)) fail(file, "no longer writes to a catalogue table directly, so take it off the WRITES_DIRECTLY list in scripts/check-repo-rules.mjs");
    WRITES_DIRECTLY.delete(rel);
  }
  for (const rel of WRITES_DIRECTLY) fail(join(root, rel), "is gone, so take it off the WRITES_DIRECTLY list in scripts/check-repo-rules.mjs");
}

if (failures.length) {
  console.error(`Repo rule check failed:\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`Repo rules OK (${migrations.length} migrations, functions dir clean, no select * from jams, member email through memberEmail, bearer tokens through appBearer, server session reads inside the middleware matcher, connected apps read-only on new tables, song_cards reuses its plan and reads only public tables, workflows use only GITHUB_TOKEN, catalogue pages cached, no preloaded lists or menus, catalogue migrations refresh it, no new direct catalogue writes).`);
