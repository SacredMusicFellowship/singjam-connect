import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

// Built from parts, so this file doesn't fail the check itself.
const LINK = ["https://app.asana", "com/0/1/2"].join(".");
const ID_NAME = `asana-${"1".repeat(16)}`;
let repo;

// Without the person's own git settings, such as signing every commit.
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
const git = (...args) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd: repo, encoding: "utf8", env: gitEnv }).trim();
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
  writeFileSync(join(repo, "first.md"), "one\ntwo\n");
  writeFileSync(join(repo, "notes.md"), `one\ntwo\nsee ${LINK}\n`);
  commit("add notes");
  rmSync(join(repo, "notes.md"));
  const head = commit("remove notes");
  assert.equal(check().status, 0);
  const result = check({ BASE: base, HEAD: head });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /commit \w+, notes\.md:3: Asana link/);
  assert.match(result.stderr, /deleting it in a new commit isn't enough/);
});

test("links to any Asana address are reported, with or without https://", () => {
  const host = LINK.slice("https://app.".length).split("/")[0];
  for (const link of [`https://${host}/x`, `https://form.${host}/?k=x`, `app.${host}/0/1/2`]) {
    assert.match(check({ PR_TITLE: "fix", PR_BODY: `see ${link}` }).stderr, /PR description:1: Asana link/, link);
  }
});

test("an id in a file's name is reported, even once it's renamed again", () => {
  const base = commit("start");
  writeFileSync(join(repo, ID_NAME), "");
  const added = commit("add an empty file");
  const now = check();
  assert.match(now.stderr, /Asana id in the file's name/);
  assert.doesNotMatch(now.stderr, /new commit isn't enough/);
  git("mv", ID_NAME, "fine");
  assert.match(check({ BASE: base, HEAD: commit("rename") }).stderr, new RegExp(`commit ${added.slice(0, 7)}, .*file's name`));
  assert.equal(check({ BASE: added, HEAD: "HEAD" }).status, 0);
});

test("a link typed while resolving a merge is reported", () => {
  const file = join(repo, "both.md");
  writeFileSync(file, "start\n");
  commit("start");
  const main = git("rev-parse", "--abbrev-ref", "HEAD");
  git("checkout", "-q", "-b", "side");
  writeFileSync(file, "side\n");
  commit("side");
  git("checkout", "-q", main);
  writeFileSync(file, "main\n");
  const base = commit("main");
  assert.throws(() => git("merge", "-q", "side"));
  writeFileSync(file, `${LINK}\n`);
  const merge = commit("merge");
  writeFileSync(file, "fine\n");
  assert.match(check({ BASE: base, HEAD: commit("tidy") }).stderr, new RegExp(`commit ${merge.slice(0, 7)}, both\\.md:\\d+: Asana link`));
});

test("a file marked -diff and a control character in a message are both read", () => {
  const base = git("rev-parse", "HEAD");
  writeFileSync(join(repo, ".gitattributes"), "*.svg -diff\n");
  writeFileSync(join(repo, "logo.svg"), LINK);
  commit("logo\x01 more text");
  rmSync(join(repo, "logo.svg"));
  assert.match(check({ BASE: base, HEAD: commit("remove it") }).stderr, /logo\.svg:1: Asana link/);
});

test("when the commit before a push is gone, the newest commit is checked", () => {
  const head = commit(`fix: see ${LINK}`);
  const result = check({ BASE: "0".repeat(40), HEAD: head });
  assert.match(result.stderr, /only the newest commit is checked/);
  assert.match(result.stderr, /commit \w+:1: Asana link/);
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
