"use strict";

const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "../..");
const workflow = fs.readFileSync(path.join(__dirname, "commitlint.yml"), "utf8");
const command = workflow.match(/^        run: \|\n((?: {10}.*\n)+)/m)?.[1];

function checkHistory(sideMessage, mergeMessage) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "commitlint-test-"));
  try {
    fs.copyFileSync(path.join(root, "commitlint.config.cjs"), path.join(directory, "commitlint.config.cjs"));
    fs.symlinkSync(path.join(root, "node_modules"), path.join(directory, "node_modules"), "dir");
    const git = (...args) => execFileSync("git", args, {
      cwd: directory,
      encoding: "utf8",
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: "Test",
        GIT_AUTHOR_EMAIL: "test@example.com",
        GIT_COMMITTER_NAME: "Test",
        GIT_COMMITTER_EMAIL: "test@example.com",
      },
    }).trim();
    git("init", "--quiet");
    const tree = git("mktree");
    const base = git("commit-tree", tree, "-m", "chore: base");
    const main = git("commit-tree", tree, "-p", base, "-m", "feat: main change");
    const side = git("commit-tree", tree, "-p", base, "-m", sideMessage);
    const head = git("commit-tree", tree, "-p", main, "-p", side, "-m", mergeMessage);
    assert.ok(command, "commitlint workflow command must exist");
    return spawnSync("bash", ["-eo", "pipefail", "-c", command], {
      cwd: directory,
      encoding: "utf8",
      env: { ...process.env, BASE_SHA: base, HEAD_SHA: head },
    });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test("ignores Git merge commits while checking valid branch commits", () => {
  const result = checkHistory("feat: side change", "Merge pull request #1 from feature");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /feat: side change/);
  assert.match(result.stdout, /feat: main change/);
});

test("rejects malformed non-merge commits even when they resemble merge messages", () => {
  const result = checkHistory("Merge pull request #2 from feature", "Merge pull request #1 from feature");
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /type-empty/);
  assert.match(result.stdout, /Merge pull request #2/);
});
