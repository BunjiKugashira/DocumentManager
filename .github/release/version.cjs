"use strict";

const { applyEdits, modify } = require("jsonc-parser");
const semver = require("semver");
const { checkVersions, SEMVER } = require("./release.cjs");

const COMMITS_QUERY = `
  query VersionCommits($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
    repository(owner: $owner, name: $repo) {
      pullRequest(number: $number) {
        headRefOid
        baseRefOid
        commits(first: 100, after: $cursor) {
          nodes { commit { message parents(first: 1) { totalCount } } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }
`;
const COMMIT_MUTATION = `
  mutation CreateVersionCommit($input: CreateCommitOnBranchInput!) {
    createCommitOnBranch(input: $input) { commit { oid } }
  }
`;

/**
 * Calculate the next version from the base and non-merge commit messages.
 * @param {string|object} base Valid semantic version or base package on the target branch.
 * @param {string[]} messages Conventional Commit messages.
 * @returns {Promise<string>} The next major, minor, or patch version.
 * @throws {Error} If the version or commit messages cannot be parsed.
 */
async function nextVersion(base, messages) {
  let baseVersion = typeof base === "string" ? base : base?.version;
  if (typeof baseVersion !== "string" || !SEMVER.test(baseVersion) || !semver.valid(baseVersion)) {
    throw new Error("The base project version must be a valid semantic version.");
  }
  if (typeof base === "object" &&
      base?.name === "repository-template-for-ai-agent-cooperation") {
    baseVersion = "0.0.1";
  }
  if (!Array.isArray(messages) || messages.some((message) => typeof message !== "string")) {
    throw new Error("Invalid pull request commit messages.");
  }
  const [{ default: parse }, { default: conventional }] = await Promise.all([
    import("@commitlint/parse"), import("conventional-changelog-conventionalcommits"),
  ]);
  const preset = await conventional();
  const commits = await Promise.all(messages.map((message) => parse(message, undefined, preset.parser)));
  const level = commits.some((commit) => commit.notes.length > 0) ? "major" :
    commits.some((commit) => commit.type?.toLowerCase() === "feat") ? "minor" : "patch";
  const version = semver.inc(baseVersion, level);
  if (version === null) throw new Error("Cannot increment the base project version.");
  return version;
}

/**
 * Replace root version metadata while preserving unrelated JSON text.
 * @param {string} packageText Package JSON text.
 * @param {string} lockText Package lock JSON text.
 * @param {string} version New semantic version.
 * @returns {{packageText: string, lockText: string}} Updated JSON texts.
 * @throws {Error} If the input or root package metadata is invalid.
 */
function versionedFiles(packageText, lockText, version) {
  const pkg = JSON.parse(packageText);
  const lock = JSON.parse(lockText);
  if (typeof pkg?.version !== "string") throw new Error("Missing package version.");
  if (typeof lock?.packages?.[""]?.version !== "string" ||
      ("version" in lock && typeof lock.version !== "string")) {
    throw new Error("Missing or invalid package lock version.");
  }
  if (typeof version !== "string" || !SEMVER.test(version)) throw new Error("Invalid project version.");
  const updatedPackage = replaceJsonValue(packageText, ["version"], version);
  let updatedLock = replaceJsonValue(lockText, ["packages", "", "version"], version);
  if ("version" in lock) updatedLock = replaceJsonValue(updatedLock, ["version"], version);
  checkVersions(null, JSON.parse(updatedPackage), JSON.parse(updatedLock));
  return { packageText: updatedPackage, lockText: updatedLock };
}

/**
 * Update a same-repository working branch using an atomic GitHub commit.
 * @param {object} github Read-only GitHub client.
 * @param {string} owner Repository owner.
 * @param {string} repo Repository name.
 * @param {number} number Pull request number.
 * @param {object} writer GitHub client authorized to write repository contents.
 * @returns {Promise<void>} Resolves after updating or when no update is needed.
 * @throws {Error} If the PR is unsafe, changes, or an API request fails.
 */
async function updatePullRequestVersion(github, owner, repo, number, writer) {
  const snapshot = await fetchCommitSnapshot(github, owner, repo, number);
  const pull = await readPull(github, owner, repo, number, snapshot);
  const [baseText, packageText, lockText] = await Promise.all([
    readFile(github, owner, repo, "package.json", snapshot.base),
    readFile(github, owner, repo, "package.json", snapshot.head),
    readFile(github, owner, repo, "package-lock.json", snapshot.head),
  ]);
  const version = await nextVersion(JSON.parse(baseText), snapshot.messages);
  const files = versionedFiles(packageText, lockText, version);
  const currentPull = await readPull(github, owner, repo, number, snapshot);
  if (currentPull.head.ref !== pull.head.ref) {
    throw new Error("Pull request branch changed during version update; rerun the workflow.");
  }
  if (files.packageText === packageText && files.lockText === lockText) return;
  const additions = [
    { path: "package.json", contents: Buffer.from(files.packageText).toString("base64") },
    { path: "package-lock.json", contents: Buffer.from(files.lockText).toString("base64") },
  ];
  const result = await writer.graphql(COMMIT_MUTATION, { input: {
    branch: { repositoryNameWithOwner: `${owner}/${repo}`, branchName: pull.head.ref },
    expectedHeadOid: snapshot.head,
    message: { headline: `chore: update project version to ${version}` },
    fileChanges: { additions },
  } });
  if (typeof result?.createCommitOnBranch?.commit?.oid !== "string") {
    throw new Error("Invalid commit response; check the pull request before retrying.");
  }
}

/**
 * Enforce the expected version and lockfile on a develop pull request.
 * @param {object} base Base package.
 * @param {object} current Pull request package.
 * @param {object} lock Pull request lockfile.
 * @param {string[]} messages Non-merge commit messages.
 * @returns {Promise<string>} The validated project version.
 * @throws {Error} If the version or lockfile is invalid or out of date.
 */
async function validatePullRequestVersion(base, current, lock, messages) {
  const expected = await nextVersion(base, messages);
  const version = checkVersions(null, current, lock);
  if (version !== expected) {
    throw new Error(`The pull request version must be ${expected}; update the branch or rerun version automation.`);
  }
  return version;
}

async function fetchCommitSnapshot(github, owner, repo, number) {
  const messages = [];
  const cursors = new Set();
  let cursor = null;
  let head;
  let base;
  do {
    const result = await github.graphql(COMMITS_QUERY, { owner, repo, number, cursor });
    const pull = result?.repository?.pullRequest;
    const commits = pull?.commits;
    if (typeof pull?.headRefOid !== "string" || typeof pull?.baseRefOid !== "string" ||
        !Array.isArray(commits?.nodes) || typeof commits.pageInfo?.hasNextPage !== "boolean") {
      throw new Error("Invalid pull request commit response.");
    }
    if (head !== undefined && (head !== pull.headRefOid || base !== pull.baseRefOid)) {
      throw new Error("Pull request changed while fetching commits; rerun the workflow.");
    }
    head = pull.headRefOid;
    base = pull.baseRefOid;
    for (const node of commits.nodes) {
      if (typeof node?.commit?.message !== "string" || !Number.isInteger(node.commit.parents?.totalCount)) {
        throw new Error("Invalid pull request commit.");
      }
      if (node.commit.parents.totalCount <= 1) messages.push(node.commit.message);
    }
    if (!commits.pageInfo.hasNextPage) break;
    cursor = commits.pageInfo.endCursor;
    if (typeof cursor !== "string" || !cursor || cursors.has(cursor)) {
      throw new Error("Invalid pull request commit pagination.");
    }
    cursors.add(cursor);
  } while (true);
  return { head, base, messages };
}

async function readFile(github, owner, repo, path, ref) {
  const response = await github.rest.repos.getContent({ owner, repo, path, ref });
  const file = response?.data;
  if (file?.type !== "file" || file.encoding !== "base64" || typeof file.content !== "string") {
    throw new Error(`Invalid GitHub response for ${path}.`);
  }
  return Buffer.from(file.content, "base64").toString("utf8");
}

async function readPull(github, owner, repo, number, snapshot) {
  const pull = (await github.rest.pulls.get({ owner, repo, pull_number: number })).data;
  if (pull?.state !== "open" || pull?.base?.ref !== "develop" ||
      typeof pull?.head?.ref !== "string" || !pull.head.repo?.id || !pull.base.repo?.id) {
    throw new Error("Invalid or closed develop pull request.");
  }
  if (pull.head.repo.id !== pull.base.repo.id) throw new Error("Fork branches must update their version manually.");
  if (["develop", "main", "master"].includes(pull.head.ref)) {
    throw new Error("Protected branches cannot receive version commits.");
  }
  if (pull.head.sha !== snapshot.head || pull.base.sha !== snapshot.base) {
    throw new Error("Pull request changed during version update; rerun the workflow.");
  }
  return pull;
}

function replaceJsonValue(text, path, version) {
  return applyEdits(text, modify(text, path, version, {}));
}

module.exports = { nextVersion, updatePullRequestVersion, validatePullRequestVersion, versionedFiles };
