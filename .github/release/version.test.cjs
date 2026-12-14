"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { nextVersion, updatePullRequestVersion, validatePullRequestVersion, versionedFiles } = require("./version.cjs");

test("chooses a patch for maintenance changes and a minor for features", async () => {
  assert.equal(await nextVersion("1.2.3", ["fix: resolve error", "chore: update docs"]), "1.2.4");
  assert.equal(await nextVersion("1.2.3", ["fix: resolve error", "feat(api): add endpoint"]), "1.3.0");
});

test("recognizes breaking headers and footers and gives major changes precedence", async () => {
  assert.equal(await nextVersion("0.2.3", ["feat(api)!: change contract", "feat: add endpoint"]), "1.0.0");
  assert.equal(await nextVersion("1.2.3", ["fix: change behavior\n\nBREAKING CHANGE: incompatible"]), "2.0.0");
});

test("calculates the first project version from 0.0.1", async () => {
  const base = { name: "repository-template-for-ai-agent-cooperation", version: "0.2.1" };
  assert.equal(await nextVersion(base, ["chore: configure repository"]), "0.0.2");
  assert.equal(await nextVersion(base, ["feat: add scanner"]), "0.1.0");
});

test("rejects invalid base versions instead of guessing", async () => {
  await assert.rejects(nextVersion("invalid", ["fix: repair"]), /version/i);
});

test("updates only root package versions without changing dependency versions", () => {
  const packageText = '{\n  "version": "1.2.3",\n  "name": "example"\n}\n';
  const lockText = '{\n  "version": "1.2.3",\n  "packages": { "": { "version": "1.2.3" }, "node_modules/a": { "version": "1.2.3" } }\n}\n';
  const files = versionedFiles(packageText, lockText, "1.2.4");
  assert.deepEqual(JSON.parse(files.packageText), { version: "1.2.4", name: "example" });
  assert.deepEqual(JSON.parse(files.lockText).packages, {
    "": { version: "1.2.4" }, "node_modules/a": { version: "1.2.3" },
  });
  assert.equal(JSON.parse(files.lockText).version, "1.2.4");
});

test("rejects missing root lock metadata rather than creating a misleading lockfile", () => {
  assert.throws(() => versionedFiles('{"version":"1.0.0"}', '{"packages":{}}', "1.0.1"), /lock/i);
});

test("blocks a stale or inconsistent version in the required pull request check", async () => {
  const base = { version: "1.2.3" };
  const current = { version: "1.2.4" };
  const lock = { version: "1.2.4", packages: { "": { version: "1.2.4" } } };
  await validatePullRequestVersion(base, current, lock, ["fix: repair"]);
  await assert.rejects(validatePullRequestVersion(base, current, lock, ["feat: add"]), /version/i);
  await assert.rejects(validatePullRequestVersion(base, current, { ...lock, version: "1.2.3" }, ["fix: repair"]), /lock/i);
});

test("checks version and commit history from actual Git commits", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "version-check-"));
  const git = (...args) => execFileSync("git", args, { cwd: directory, encoding: "utf8", stdio: "pipe" }).trim();
  const writeVersion = (version) => {
    fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify({ version }));
    fs.writeFileSync(path.join(directory, "package-lock.json"), JSON.stringify({
      version, packages: { "": { version } },
    }));
  };
  const commit = (message) => {
    git("add", "package.json", "package-lock.json");
    git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false",
      "-c", "core.hooksPath=/dev/null", "commit", "-m", message);
    return git("rev-parse", "HEAD");
  };
  try {
    git("init", "-b", "feature/test");
    writeVersion("1.2.3");
    const base = commit("chore: initialize");
    writeVersion("1.3.0");
    const head = commit("feat: add feature");
    const run = (baseSha) => execFileSync(process.execPath, [path.join(__dirname, "check-develop.cjs")], {
      cwd: directory, encoding: "utf8", stdio: "pipe", env: { ...process.env, BASE_SHA: baseSha, HEAD_SHA: head },
    });
    assert.match(run(base), /1\.3\.0/);
    assert.throws(() => run("invalid"), /failed/i);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("updates a working branch atomically using every pull request commit", async () => {
  const fixture = createFixture({ pages: [["fix: repair"], ["feat: improve"]] });
  await updatePullRequestVersion(fixture.github, "owner", "repo", 7, fixture.github);
  assert.equal(fixture.mutations.length, 1);
  const input = fixture.mutations[0];
  assert.equal(input.expectedHeadOid, "head");
  assert.equal(input.branch.branchName, "feature/work");
  const files = Object.fromEntries(input.fileChanges.additions.map((file) => [
    file.path, JSON.parse(Buffer.from(file.contents, "base64").toString("utf8")),
  ]));
  assert.equal(files["package.json"].version, "1.3.0");
  assert.equal(files["package-lock.json"].packages[""].version, "1.3.0");
});

test("uses a separate write-only app client for the version commit", async () => {
  const fixture = createFixture();
  const graphql = fixture.github.graphql;
  const writer = { graphql };
  fixture.github.graphql = async (query, variables) => {
    if (query.includes("mutation")) throw new Error("Read-only client cannot write");
    return graphql(query, variables);
  };
  await updatePullRequestVersion(fixture.github, "owner", "repo", 7, writer);
  assert.equal(fixture.mutations.length, 1);
});

test("does not commit again when the version already matches", async () => {
  const fixture = createFixture({ headVersion: "1.2.4" });
  await updatePullRequestVersion(fixture.github, "owner", "repo", 7, fixture.github);
  assert.equal(fixture.mutations.length, 0);
});

test("never writes to forks or protected branches", async () => {
  for (const options of [{ fork: true }, { headRef: "main" }, { headRef: "develop" }]) {
    const fixture = createFixture(options);
    await assert.rejects(updatePullRequestVersion(fixture.github, "owner", "repo", 7, fixture.github), /branch|fork/i);
    assert.equal(fixture.mutations.length, 0);
  }
});

test("rejects a pull request that changes during processing", async () => {
  const fixture = createFixture({ stale: true });
  await assert.rejects(updatePullRequestVersion(fixture.github, "owner", "repo", 7, fixture.github), /changed/i);
  assert.equal(fixture.mutations.length, 0);
});

test("does not write the former branch if a pull request is retargeted to another head", async () => {
  const fixture = createFixture({ changedHeadRef: true });
  await assert.rejects(updatePullRequestVersion(fixture.github, "owner", "repo", 7, fixture.github), /changed/i);
  assert.equal(fixture.mutations.length, 0);
});

test("propagates atomic commit failures instead of claiming success", async () => {
  const fixture = createFixture({ mutationError: true });
  await assert.rejects(updatePullRequestVersion(fixture.github, "owner", "repo", 7, fixture.github), /conflict/i);
});

function createFixture({ pages = [["fix: repair"]], headVersion = "1.2.3", fork = false,
  headRef = "feature/work", stale = false, changedHeadRef = false, mutationError = false } = {}) {
  const mutations = [];
  let pullReads = 0;
  const pull = {
    state: "open",
    head: { sha: stale ? "new-head" : "head", ref: headRef, repo: { id: fork ? 2 : 1 } },
    base: { sha: "base", ref: "develop", repo: { id: 1 } },
  };
  const packageText = (version) => JSON.stringify({ version, name: "example" });
  const lockText = (version) => JSON.stringify({ version, packages: { "": { version } } });
  const github = {
    graphql: async (query, variables) => {
      if (query.includes("mutation")) {
        if (mutationError) throw new Error("Head conflict");
        mutations.push(variables.input);
        return { createCommitOnBranch: { commit: { oid: "new-commit" } } };
      }
      const index = variables.cursor === null ? 0 : Number(variables.cursor);
      return { repository: { pullRequest: {
        headRefOid: "head", baseRefOid: "base",
        commits: {
          nodes: pages[index].map((message) => ({ commit: { message, parents: { totalCount: 1 } } })),
          pageInfo: { hasNextPage: index + 1 < pages.length, endCursor: String(index + 1) },
        },
      } } };
    },
    rest: {
      pulls: { get: async () => {
        pullReads += 1;
        if (changedHeadRef && pullReads > 1) {
          return { data: { ...pull, head: { ...pull.head, ref: "feature/other" } } };
        }
        return { data: pull };
      } },
      repos: { getContent: async ({ path, ref }) => {
        const version = ref === "base" ? "1.2.3" : headVersion;
        const text = path === "package.json" ? packageText(version) : lockText(version);
        return { data: { type: "file", encoding: "base64", content: Buffer.from(text).toString("base64") } };
      } },
    },
  };
  return { github, mutations };
}
