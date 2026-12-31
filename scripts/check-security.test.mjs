import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

// Built from parts, so this file doesn't fail the check itself.
const LINK = ["https://app.asana", "com/0/1/2"].join(".");
let repo;

const git = (...args) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd: repo, encoding: "utf8" }).trim();
const commit = (message) => {
  git("add", "-A");
  git("commit", "-q", "--allow-empty", "-m", message);
  return git("rev-parse", "HEAD");
};
const check = (env = {}) =>
  spawnSync(process.execPath, [join(repo, "scripts/check-security.mjs")], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, ...env },
  });

before(() => {
  // The space checks that the script copes with one in the path.
  repo = join(mkdtempSync(join(tmpdir(), "singjam-")), "my repo");
  mkdirSync(join(repo, "scripts"), { recursive: true });
  cpSync(fileURLToPath(new URL("check-security.mjs", import.meta.url)), join(repo, "scripts/check-security.mjs"));
  git("init", "-q");
});
after(() => rmSync(join(repo, ".."), { recursive: true, force: true }));

test("a link removed by a later commit is still reported", () => {
  const base = commit("start");
  writeFileSync(join(repo, "notes.md"), `see ${LINK}\n`);
  commit("add notes");
  rmSync(join(repo, "notes.md"));
  const head = commit("remove notes");
  assert.equal(check().status, 0);
  const result = check({ BASE: base, HEAD: head });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /added line.*Asana link/);
});

test("a link in a commit message or the PR's text is reported", () => {
  const base = git("rev-parse", "HEAD");
  assert.match(check({ BASE: base, HEAD: commit(`fix: see ${LINK}`) }).stderr, /commit \w+:1: Asana link/);
  assert.match(check({ PR_TITLE: "fix", PR_BODY: LINK }).stderr, /PR description:1: Asana link/);
});

test("the message only mentions a PR when there is one", () => {
  assert.doesNotMatch(check({ PR_TITLE: "", PR_BODY: "" }).stdout, /PR title/);
  assert.match(check({ PR_TITLE: "fix: a bug", PR_BODY: "" }).stdout, /PR title/);
});

test("a push passes the commits just added to main", () => {
  const workflow = readFileSync(new URL("../.github/workflows/security.yml", import.meta.url), "utf8");
  assert.match(workflow, /BASE: \$\{\{ github\.event\.pull_request\.base\.sha \|\| github\.event\.before \}\}/);
  assert.match(workflow, /HEAD: \$\{\{ github\.event\.pull_request\.head\.sha \|\| github\.sha \}\}/);
});
