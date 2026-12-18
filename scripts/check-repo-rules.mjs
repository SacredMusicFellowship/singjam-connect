// Repo rules that have bitten us, checked on every PR (see CLAUDE.md).
// No dependencies; run with `node scripts/check-repo-rules.mjs`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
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

if (failures.length) {
  console.error(`Repo rule check failed:\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`Repo rules OK (${migrations.length} migrations, functions dir clean, no select * from jams, member email through memberEmail, bearer tokens through appBearer, connected apps read-only on new tables, workflows use only GITHUB_TOKEN).`);
