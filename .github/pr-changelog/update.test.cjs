"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const { formatChangelog, replaceChangelog, updatePullRequest } = require("./update.cjs");

const START = "<!-- pr-changelog:start -->";
const END = "<!-- pr-changelog:end -->";
const block = (text) => `${START}\n## Changelog\n\n${text}\n${END}`;

test("adds a changelog after the existing description", () => {
  assert.equal(
    replaceChangelog("Summary\n\nManual details", ["feat: add search", "fix: handle errors"]),
    `Summary\n\nManual details\n\n${block("- ` feat: add search `\n- ` fix: handle errors `")}`,
  );
});

test("refreshes only the marked section and preserves surrounding text", () => {
  const body = `Before\n\n${block("- old")}\n\nAfter\n`;
  assert.equal(
    replaceChangelog(body, ["docs: improve guide"]),
    `Before\n\n${block("- ` docs: improve guide `")}\n\nAfter\n`,
  );
});

test("rejects incomplete or duplicate markers instead of overwriting text", () => {
  for (const body of [START, END, `${END}\n${START}`, `${START}\n${START}\n${END}`]) {
    assert.throws(() => replaceChangelog(body, ["fix: example"]), /markers/i);
  }
});

test("renders special commit text safely and handles an empty commit list", () => {
  assert.equal(
    formatChangelog(["fix: `code` <tag> @someone <!-- pr-changelog:end -->"]),
    "- `` fix: `code` <tag> @someone <!-- pr-changelog:end --> ``",
  );
  assert.equal(formatChangelog([]), "No commits.");
});

test("fetches every commit page and updates the current PR description", async () => {
  const calls = [];
  const github = {
    graphql: async (_query, variables) => {
      calls.push(variables.cursor);
      return page(variables.cursor ? ["fix: second"] : ["feat: first"], !variables.cursor);
    },
    rest: { pulls: {
      get: async () => ({ data: pull("Summary") }),
      update: async (request) => { calls.push(request.body); },
    } },
  };
  await updatePullRequest(github, "owner", "repo", 42);
  assert.deepEqual(calls, [
    null,
    "next",
    `Summary\n\n${block("- ` feat: first `\n- ` fix: second `")}`,
  ]);
});

test("does not rewrite an unchanged changelog", async () => {
  let fetched = false;
  let updated = false;
  const github = {
    graphql: async () => page(["feat: first"], false),
    rest: { pulls: {
      get: async () => {
        fetched = true;
        return { data: pull(block("- ` feat: first `")) };
      },
      update: async () => { updated = true; },
    } },
  };
  await updatePullRequest(github, "owner", "repo", 42);
  assert.equal(fetched, true);
  assert.equal(updated, false);
});

test("rejects a stale commit snapshot rather than publishing an outdated changelog", async () => {
  let updated = false;
  const github = {
    graphql: async () => page(["feat: first"], false),
    rest: { pulls: {
      get: async () => ({ data: { ...pull("Summary"), head: { sha: "new-head" } } }),
      update: async () => { updated = true; },
    } },
  };
  await assert.rejects(updatePullRequest(github, "owner", "repo", 42), /changed/i);
  assert.equal(updated, false);
});

test("propagates GitHub API errors", async () => {
  const github = { graphql: async () => { throw new Error("API unavailable"); } };
  await assert.rejects(updatePullRequest(github, "owner", "repo", 42), /API unavailable/);
});

test("rejects malformed pull request responses explicitly", async () => {
  const github = {
    graphql: async () => page(["feat: first"], false),
    rest: { pulls: { get: async () => ({ data: {} }) } },
  };
  await assert.rejects(updatePullRequest(github, "owner", "repo", 42), /invalid pull request response/i);
});

test("rejects repeated pagination cursors instead of looping", async () => {
  const github = { graphql: async () => page(["feat: first"], true) };
  await assert.rejects(updatePullRequest(github, "owner", "repo", 42), /pagination/i);
});

test("rejects changes between commit pages", async () => {
  const github = {
    graphql: async (_query, variables) => {
      const result = page(["feat: first"], !variables.cursor);
      if (variables.cursor) result.repository.pullRequest.headRefOid = "new-head";
      return result;
    },
  };
  await assert.rejects(updatePullRequest(github, "owner", "repo", 42), /changed/i);
});

function page(headlines, hasNextPage) {
  return { repository: { pullRequest: {
    headRefOid: "head",
    baseRefOid: "base",
    commits: {
      nodes: headlines.map((messageHeadline) => ({ commit: { messageHeadline } })),
      pageInfo: { hasNextPage, endCursor: hasNextPage ? "next" : null },
    },
  } } };
}

function pull(body) {
  return { body, head: { sha: "head" }, base: { sha: "base" } };
}
