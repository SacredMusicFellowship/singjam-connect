// Makes each mistake the cost rules forbid in a copy of the code, and checks that
// check-repo-rules.mjs catches it. Run with `node --test scripts/*.test.mjs`.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const copy = mkdtempSync(join(tmpdir(), "repo-rules-"));
after(() => rmSync(copy, { recursive: true, force: true }));

const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "apps", "packages", "scripts", "supabase/migrations", ".github"], { cwd: root, encoding: "utf8" });
for (const file of listed.split("\0")) if (file && existsSync(join(root, file))) cpSync(join(root, file), join(copy, file));

// Runs the script with one file changed or added, then puts it back.
function run(file, change) {
  const path = join(copy, file);
  const before = existsSync(path) ? readFileSync(path, "utf8") : null;
  const after = change(before);
  assert.notEqual(after, before, `the change to ${file} did nothing`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, after);
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(copy, "scripts/check-repo-rules.mjs")], { encoding: "utf8" });
  if (before === null) rmSync(path);
  else writeFileSync(path, before);
  return { status, output: stdout + stderr };
}

const MIDDLEWARE = "apps/web/middleware.ts";
const GENRE = "apps/web/app/genres/[slug]/page.tsx";
const ADDED = "apps/web/components/ZzAdded.tsx";
const MIGRATION = "supabase/migrations/999_example.sql";
const link = (address) => () => `import Link from "next/link";\nexport default ({ slug, id, item }) => <Link className="card" href=${address}>Open</Link>;\n`;
const file = (text) => () => text;

const CAUGHT = [
  ["a middleware matcher that matches everything", MIDDLEWARE, (s) => s.replace(/matcher: \[[\s\S]*?\]/, 'matcher: ["/((?!_next).*)"]'), "must name each path"],
  ["a middleware matcher that isn't a list", MIDDLEWARE, (s) => s.replace(/matcher: \[[\s\S]*?\]/, "matcher: PATHS"), "must be a list of paths"],
  ["the middleware on a catalogue page", MIDDLEWARE, (s) => s.replace('"/set/:path*"', '"/set/:path*", "/songs/:path*"'), "can't list \"/songs/:path*\""],
  ["refreshing every page at once", "apps/web/lib/zzAdded.ts", file('revalidatePath("/", "layout");\n'), "refreshes every page"],
  ["a catalogue page with a shorter expiry", GENRE, (s) => s.replace("revalidate = 604800", "revalidate = 3600"), "revalidate = 604800"],
  ["a catalogue page with no expiry", GENRE, (s) => s.replace("export const revalidate = 604800;", ""), "revalidate = 604800"],
  ["a catalogue page built for every visit", GENRE, (s) => `${s}\nexport const dynamic = "force-dynamic";\n`, "can't set `dynamic`"],
  ["a catalogue page that reads the address", GENRE, (s) => `${s}\nconst read = ({ searchParams }) => searchParams;\n`, "can't read searchParams"],
  ["a catalogue page that reads cookies", GENRE, (s) => `${s}\nconst read = () => cookies();\n`, "can't read searchParams"],
  ["a new catalogue page elsewhere", "apps/web/app/zz/page.tsx", file('import BrowsePage from "@/components/browse/BrowsePage";\n'), "revalidate = 604800"],
  ["a menu link", "apps/web/components/TopNav.tsx", (s) => s.replace("<Link prefetch={false}", "<Link"), "needs prefetch={false}"],
  ["a link in a list", ADDED, file('import Link from "next/link";\nexport default ({ items }) => items.map((i) => <Link key={i} href="/about">{i}</Link>);\n'), "needs prefetch={false}"],
  ["a link in an editors' list", "apps/web/app/admin/songs/AdminSongsTable.tsx", (s) => s.replace("<Link prefetch={false}", "<Link"), "needs prefetch={false}"],
  ["a link to a song", ADDED, link("{`/songs/${slug}`}"), "needs prefetch={false}"],
  ["a link to a genre, written out", ADDED, link("{`/genres/${slug}`}"), "needs prefetch={false}"],
  ["a link to a chapter", ADDED, link("{`/scripture/${slug}/${id}`}"), "needs prefetch={false}"],
  ["a link through browsePath", ADDED, link('{slug ? browsePath("genre", slug) : "/browse"}'), "needs prefetch={false}"],
  ["a link to a jam with a query", ADDED, link("{`/jam/${id}?tab=songs`}"), "needs prefetch={false}"],
  ["a link whose address is in a variable", ADDED, link("{item.href}"), "needs prefetch={false}"],
  ["a migration that changes songs and doesn't say so", MIGRATION, file("update public.songs set title = 'x' where id = 'y';\n"), "mark_catalogue_changed"],
  ["a migration that changes songs after saying so", MIGRATION, file("select public.mark_catalogue_changed(null, 'x');\ndelete from tunes where id = 'y';\n"), "mark_catalogue_changed"],
  ["a migration that changes songs in a do block", MIGRATION, file("do $$ begin insert into public.song_tags (song_id) values ('y'); end $$;\n"), "mark_catalogue_changed"],
  ["a new file that writes to songs", "apps/web/lib/zzAdded.ts", file('await db\n  .from("songs")\n  .update({ title });\n'), "writes to a catalogue table directly"],
  ["a new file that writes to a table in a variable", "apps/web/lib/zzAdded.ts", file("await db.from(table).delete().eq(key, id);\n"), "writes to a catalogue table directly"],
  ["a listed file that no longer writes", "apps/web/lib/youtubeBackfill.ts", file("export {};\n"), "take it off the WRITES_DIRECTLY list"],
];

const ALLOWED = [
  ["the code as it is", ADDED, file("export {};\n")],
  ["a link to a fixed page", ADDED, link('"/about"')],
  ["a link to a jam's edit page", ADDED, link("{`/jam/${id}/edit`}")],
  ["a sign-in link that comes back to a jam", ADDED, link("{`/auth?next=${jamPath({ id })}`}")],
  ["a migration that says what it changed", MIGRATION, file("update public.songs set title = 'x' where id = 'y';\nselect public.mark_catalogue_changed(null, '999_example.sql');\n")],
  ["a migration that only defines a function", MIGRATION, file("create or replace function public.zz() returns void language sql as $$ update public.songs set title = 'x' $$;\n")],
  ["a new file that reads songs", "apps/web/lib/zzAdded.ts", file('await db.from("songs").select("id");\nawait db.from(table).select("id");\n')],
];

for (const [name, path, change, message] of CAUGHT) {
  test(`catches ${name}`, () => {
    const { status, output } = run(path, change);
    assert.equal(status, 1, output);
    assert.ok(output.includes(path) && output.includes(message), output);
  });
}
for (const [name, path, change] of ALLOWED) {
  test(`allows ${name}`, () => {
    const { status, output } = run(path, change);
    assert.equal(status, 0, output);
  });
}
