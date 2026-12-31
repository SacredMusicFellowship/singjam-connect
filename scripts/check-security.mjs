// Security check, run on every PR and push to main (see CLAUDE.md). The repo is
// public, so it looks for internal details that must never be published: in every
// tracked file and its name, in every commit being added (its message, and names and
// lines a later commit removed again) and, on a PR, in its title and description.
// Add a rule to RULES whenever we find something else that shouldn't go public.
// No dependencies; run with `node scripts/check-security.mjs`. On a PR, CI passes
// PR_TITLE, PR_BODY, BASE and HEAD. On a push it passes BASE and HEAD.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RULES = [
  {
    name: "Asana link",
    pattern: /\basana\.com\/\S*/gi,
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

function scan(where, text, firstLine = 1) {
  const lines = text.split("\n");
  for (const rule of RULES) {
    lines.forEach((line, i) => {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line)) failures.push(`${where}:${firstLine + i}: ${rule.name} (${rule.fix})`);
    });
  }
}

// A name can hold an id too, so report which file without the line number.
function scanName(where, file) {
  for (const rule of RULES) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(file)) failures.push(`${where}${file}: ${rule.name} in the file's name (${rule.fix})`);
  }
}

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
const paths = (...args) => git(...args).split("\0").filter(Boolean);

let files = 0;
for (const file of paths("ls-files", "-z")) {
  scanName("", file);
  let buf;
  try { buf = readFileSync(`${root}/${file}`); } catch { continue; }
  if (buf.includes(0)) continue; // binary
  files++;
  scan(file, buf.toString("utf8"));
}

if (process.env.PR_TITLE) scan("PR title", process.env.PR_TITLE);
if (process.env.PR_BODY) scan("PR description", process.env.PR_BODY);

function commitExists(ref) {
  try {
    execFileSync("git", ["cat-file", "-e", `${ref}^{commit}`], { cwd: root, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

const inFiles = failures.length;
let commits = 0;
const { BASE, HEAD } = process.env;
if (BASE && HEAD) {
  // After a force push, or when a branch is new, the commit before it isn't here.
  const known = commitExists(BASE);
  if (!known) console.warn(`The commit before this push (${BASE.slice(0, 7)}) isn't in the history, so only the newest commit is checked.`);
  const shas = git("rev-list", ...(known ? [`${BASE}..${HEAD}`] : ["--max-count=1", HEAD])).split("\n").filter(Boolean);
  for (const sha of shas) {
    commits++;
    const commit = `commit ${sha.slice(0, 7)}`;
    scan(commit, git("log", "-1", "--format=%B", sha));
    // remerge shows only what a merge commit changed by hand.
    const show = ["show", "--format=", "--diff-merges=remerge"];
    for (const file of paths(...show, "--name-only", "--diff-filter=ACR", "-z", sha)) scanName(`${commit}, `, file);
    let file = "";
    let line = 0; // 0 while in a file's header
    for (const text of git("-c", "core.quotePath=false", ...show, "--unified=0", "--text", "--no-color", "--no-ext-diff", "--dst-prefix=b/", sha).split("\n")) {
      if (text.startsWith("diff --git ")) line = 0;
      else if (text.startsWith("@@ ")) line = Number(text.match(/\+(\d+)/)[1]);
      else if (line && text.startsWith("+")) scan(`${commit}, ${file}`, text.slice(1), line++);
      else if (!line && text.startsWith("+++ ")) file = text.slice("+++ b/".length).trimEnd();
    }
  }
}

if (failures.length) {
  console.error(`Security check failed. The repo is public, so these must not go in it:\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  if (failures.length > inFiles) {
    console.error("A problem in a commit is already public, and deleting it in a new commit isn't enough. Tell the engineering lead, then rewrite the branch without it (git rebase) and force-push.");
  }
  process.exit(1);
}
console.log(`Security OK (${files} files${process.env.PR_TITLE ? ", PR title and description" : ""}${BASE && HEAD ? `, ${commits} commits` : ""}; rules: ${RULES.map((r) => r.name).join(", ")}).`);
