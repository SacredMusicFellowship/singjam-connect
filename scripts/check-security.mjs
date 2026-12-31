// Security check, run on every PR and push to main (see CLAUDE.md). The repo is
// public, so it looks for internal details that must never be published: in every
// tracked file, in every commit being added (its message, and lines a later commit
// removed again) and, on a PR, in its title and description.
// Add a rule to RULES whenever we find something else that shouldn't go public.
// No dependencies; run with `node scripts/check-security.mjs`. On a PR, CI passes
// PR_TITLE, PR_BODY, BASE and HEAD. On a push it passes BASE and HEAD.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RULES = [
  {
    name: "Asana link",
    pattern: /https?:\/\/(?:app\.)?asana\.com\/\S*/gi,
    fix: "refer to the task by its Task ID, such as ENG-107; the engineering lead gives out access",
  },
  {
    name: "Asana id",
    pattern: /\b(?:gid\W{0,10}\d{13,20}|asana\b[^\n]{0,80}?\b\d{13,20})\b/gi,
    fix: "leave out Asana workspace, project and task ids",
  },
];

const root = fileURLToPath(new URL("..", import.meta.url));
const failures = [];

function scan(where, text) {
  const lines = text.split("\n");
  for (const rule of RULES) {
    lines.forEach((line, i) => {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line)) failures.push(`${where}:${i + 1}: ${rule.name} (${rule.fix})`);
    });
  }
}

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

let files = 0;
for (const file of git("ls-files", "-z").split("\0").filter(Boolean)) {
  let buf;
  try { buf = readFileSync(`${root}/${file}`); } catch { continue; }
  if (buf.includes(0)) continue; // binary
  files++;
  scan(file, buf.toString("utf8"));
}

if (process.env.PR_TITLE) scan("PR title", process.env.PR_TITLE);
if (process.env.PR_BODY) scan("PR description", process.env.PR_BODY);

let commits = 0;
const { BASE, HEAD } = process.env;
if (BASE && HEAD) {
  for (const entry of git("log", "--format=%H%x00%B%x01", `${BASE}..${HEAD}`).split("\x01")) {
    const [sha, message] = entry.trim().split("\0");
    if (!sha) continue;
    commits++;
    scan(`commit ${sha.slice(0, 7)}`, message ?? "");
    const added = git("show", "--format=", "--unified=0", "--no-color", "--no-ext-diff", "--diff-merges=remerge", sha)
      .split("\n")
      .filter((line) => line.startsWith("+"));
    scan(`commit ${sha.slice(0, 7)}, added line`, added.join("\n"));
  }
}

if (failures.length) {
  console.error(`Security check failed. The repo is public, so these must not go in it:\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`Security OK (${files} files${process.env.PR_TITLE ? ", PR title and description" : ""}${BASE && HEAD ? `, ${commits} commits` : ""}; rules: ${RULES.map((r) => r.name).join(", ")}).`);
