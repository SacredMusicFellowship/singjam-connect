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

if (failures.length) {
  console.error(`Repo rule check failed:\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`Repo rules OK (${migrations.length} migrations, functions dir clean, no select * from jams, member email through memberEmail, bearer tokens through appBearer, server session reads inside the middleware matcher, connected apps read-only on new tables, song_cards reuses its plan and reads only public tables, workflows use only GITHUB_TOKEN).`);
