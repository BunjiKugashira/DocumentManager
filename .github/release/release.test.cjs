"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const test = require("node:test");

const { assertTagUnused, checkVersions, publishRelease, readBasePackage } = require("./release.cjs");

const current = { version: "1.2.0" };
const lock = { version: "1.2.0", packages: { "": { version: "1.2.0" } } };
const notFound = () => Object.assign(new Error("Not found"), { status: 404 });

test("accepts a new release version and a consistent lockfile", () => {
  assert.equal(checkVersions({ version: "1.1.0" }, current, lock), "1.2.0");
  assert.equal(checkVersions(null, current, lock), "1.2.0");
});

test("rejects unchanged, invalid, and inconsistent release versions", () => {
  assert.throws(() => checkVersions(current, current, lock), /change/i);
  assert.throws(() => checkVersions(null, { version: "invalid" }, lock), /version/i);
  assert.throws(() => checkVersions(null, current, { packages: { "": { version: "1.1.0" } } }), /lock/i);
  assert.throws(() => checkVersions(null, current, { ...lock, version: "1.1.0" }), /lock/i);
});

test("accepts an unused release tag before merging", async () => {
  const github = { rest: { git: { getRef: async () => { throw notFound(); } } } };
  await assertTagUnused(github, "owner", "repo", "1.2.0");
});

test("rejects an already used release tag before merging", async () => {
  const github = { rest: { git: { getRef: async () => ({ data: { object: { type: "commit", sha: "sha" } } }) } } };
  await assert.rejects(assertTagUnused(github, "owner", "repo", "1.2.0"), /tag/i);
});

test("reads the package from an actual base commit and rejects invalid revisions", () => {
  const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const expected = JSON.parse(execFileSync("git", ["show", `${sha}:package.json`], { encoding: "utf8" }));
  assert.deepEqual(readBasePackage(sha), expected);
  assert.throws(() => readBasePackage("invalid"), /SHA/i);
});

test("creates a tag at the merged commit and publishes generated notes", async () => {
  const calls = [];
  const github = {
    rest: {
      git: {
        getRef: async () => { throw notFound(); },
        createRef: async (request) => { calls.push(["tag", request]); },
      },
      repos: {
        getReleaseByTag: async () => { throw notFound(); },
        createRelease: async (request) => { calls.push(["release", request]); },
      },
    },
  };
  await publishRelease(github, "owner", "repo", "commit-sha", "1.2.0");
  assert.deepEqual(calls, [
    ["tag", { owner: "owner", repo: "repo", ref: "refs/tags/v1.2.0", sha: "commit-sha" }],
    ["release", {
      owner: "owner", repo: "repo", tag_name: "v1.2.0", target_commitish: "commit-sha",
      name: "v1.2.0", generate_release_notes: true, prerelease: false,
    }],
  ]);
});

test("retries an existing tag at the same commit and marks prereleases", async () => {
  const calls = [];
  const github = {
    rest: {
      git: { getRef: async () => ({ data: { object: { type: "commit", sha: "commit-sha" } } }) },
      repos: {
        getReleaseByTag: async () => { throw notFound(); },
        createRelease: async (request) => { calls.push(request); },
      },
    },
  };
  await publishRelease(github, "owner", "repo", "commit-sha", "1.2.0-rc.1");
  assert.equal(calls[0].prerelease, true);
  assert.equal(calls[0].tag_name, "v1.2.0-rc.1");
});

test("does not republish a release already created for the same commit", async () => {
  const github = {
    rest: {
      git: { getRef: async () => ({ data: { object: { type: "commit", sha: "commit-sha" } } }) },
      repos: { getReleaseByTag: async () => ({ data: { draft: false } }) },
    },
  };
  assert.equal(await publishRelease(github, "owner", "repo", "commit-sha", "1.2.0"), "already published");
});

test("rejects an existing tag targeting a different commit", async () => {
  const github = {
    rest: { git: { getRef: async () => ({ data: { object: { type: "commit", sha: "other" } } }) } },
  };
  await assert.rejects(publishRelease(github, "owner", "repo", "commit-sha", "1.2.0"), /tag/i);
});

test("propagates GitHub API errors rather than treating them as missing", async () => {
  const github = { rest: { git: { getRef: async () => { throw new Error("API unavailable"); } } } };
  await assert.rejects(publishRelease(github, "owner", "repo", "commit-sha", "1.2.0"), /API unavailable/);
});

test("rejects malformed tag responses instead of assuming a tag is unused", async () => {
  const malformedTag = { rest: { git: { getRef: async () => ({ data: null }) } } };
  await assert.rejects(assertTagUnused(malformedTag, "owner", "repo", "1.2.0"), /invalid.*tag/i);
});

test("rejects malformed release responses instead of assuming publication", async () => {
  const malformedRelease = {
    rest: {
      git: { getRef: async () => ({ data: { object: { type: "commit", sha: "commit-sha" } } }) },
      repos: { getReleaseByTag: async () => ({ data: {} }) },
    },
  };
  await assert.rejects(publishRelease(malformedRelease, "owner", "repo", "commit-sha", "1.2.0"), /invalid.*release/i);
});
