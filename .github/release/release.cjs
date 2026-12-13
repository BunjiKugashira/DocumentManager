"use strict";

const { execFileSync } = require("node:child_process");

/** Pattern for complete semantic versions, including optional prerelease and build metadata. */
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

/**
 * Reject a version whose release tag already exists.
 * @param {object} github Authenticated GitHub client.
 * @param {string} owner Repository owner.
 * @param {string} repo Repository name.
 * @param {string} version Valid project version.
 * @returns {Promise<void>} Resolves when the tag is available.
 * @throws {Error} If the tag exists or the API request fails.
 */
async function assertTagUnused(github, owner, repo, version) {
  const ref = await findTag(github, owner, repo, version);
  if (ref !== null) throw new Error(`Release tag v${version} already exists.`);
}

/**
 * Validate the release version and the lockfile against the base branch.
 * @param {object|null} base Base package, or null when it does not yet exist.
 * @param {object} current Current package.
 * @param {object} lock Current package lock.
 * @returns {string} The validated project version.
 * @throws {Error} If the version is invalid, unchanged, or inconsistent.
 */
function checkVersions(base, current, lock) {
  const version = current?.version;
  if (typeof version !== "string" || !SEMVER.test(version)) {
    throw new Error("The project version must be a valid semantic version.");
  }
  if (base !== null && (typeof base?.version !== "string" || !SEMVER.test(base.version))) {
    throw new Error("The base project version must be a valid semantic version.");
  }
  if (base?.version === version) {
    throw new Error("Change the project version before merging into main.");
  }
  if (lock?.packages?.[""]?.version !== version ||
      (lock.version !== undefined && lock.version !== version)) {
    throw new Error("The package lock version must match the project version.");
  }
  return version;
}

/**
 * Publish a release for the exact merged commit, or resume a failed attempt.
 * @param {object} github Authenticated GitHub client.
 * @param {string} owner Repository owner.
 * @param {string} repo Repository name.
 * @param {string} sha The merged commit SHA.
 * @param {string} version Valid project version.
 * @returns {Promise<string>} The publication outcome.
 * @throws {Error} If the tag targets another commit or GitHub reports an error.
 */
async function publishRelease(github, owner, repo, sha, version) {
  const tag = `v${version}`;
  const ref = await findTag(github, owner, repo, version);
  if (ref === null) {
    await github.rest.git.createRef({ owner, repo, ref: `refs/tags/${tag}`, sha });
  } else if (ref.object?.type !== "commit" || ref.object.sha !== sha) {
    throw new Error(`Release tag ${tag} does not point to the merged commit.`);
  }

  const release = await findRelease(github, owner, repo, tag);
  if (release !== null) {
    if (release.draft) throw new Error(`Release ${tag} is an unpublished draft.`);
    return "already published";
  }
  await github.rest.repos.createRelease({
    owner, repo, tag_name: tag, target_commitish: sha, name: tag,
    generate_release_notes: true, prerelease: version.split("+")[0].includes("-"),
  });
  return "published";
}

/**
 * Read the package at a pull request's base commit.
 * @param {string} sha The base commit SHA.
 * @returns {object|null} The package, or null when the base has no package.
 * @throws {Error} If the SHA, Git operation, or JSON is invalid.
 */
function readBasePackage(sha) {
  if (typeof sha !== "string" || !/^[0-9a-f]{40,64}$/i.test(sha)) {
    throw new Error("A valid base commit SHA is required.");
  }
  const paths = execFileSync("git", ["ls-tree", "--name-only", sha, "--", "package.json"], { encoding: "utf8" });
  if (!paths.trim()) return null;
  return JSON.parse(execFileSync("git", ["show", `${sha}:package.json`], { encoding: "utf8" }));
}

async function findRelease(github, owner, repo, tag) {
  try {
    const release = (await github.rest.repos.getReleaseByTag({ owner, repo, tag })).data;
    if (typeof release?.draft !== "boolean") {
      throw new Error("Invalid GitHub release response.");
    }
    return release;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

async function findTag(github, owner, repo, version) {
  try {
    const ref = (await github.rest.git.getRef({ owner, repo, ref: `tags/v${version}` })).data;
    if (typeof ref?.object?.type !== "string" || typeof ref.object.sha !== "string") {
      throw new Error("Invalid GitHub tag response.");
    }
    return ref;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

module.exports = { SEMVER, assertTagUnused, checkVersions, publishRelease, readBasePackage };
