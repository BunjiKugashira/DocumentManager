"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const rulesets = [
  { file: "develop", ruleset: require("./develop.json"), branches: ["refs/heads/develop"] },
  { file: "master and main", ruleset: require("./master-and-main.json"), branches: ["refs/heads/master", "refs/heads/main"] },
];

test("protects only the intended branches without bypass", () => {
  for (const { file, ruleset, branches } of rulesets) {
    assert.equal(ruleset.target, "branch", file);
    assert.equal(ruleset.enforcement, "active", file);
    assert.deepEqual(ruleset.conditions.ref_name, { include: branches, exclude: [] }, file);
    assert.deepEqual(ruleset.bypass_actors, [], file);
  }
});

test("requires pull requests without blocking their merge", () => {
  for (const { file, ruleset } of rulesets) {
    assert.ok(Array.isArray(ruleset.rules), file);
    const pullRequest = ruleset.rules.find((rule) => rule.type === "pull_request");
    assert.ok(pullRequest, file);
    assert.equal(ruleset.rules.some((rule) => rule.type === "update"), false, file);
  }
});

test("allows merge commits and rebases into develop", () => {
  const pullRequest = rulesets[0].ruleset.rules.find((rule) => rule.type === "pull_request");
  assert.ok(pullRequest);
  assert.deepEqual(pullRequest.parameters.allowed_merge_methods, ["merge", "rebase"]);
});

test("requires merge commits into master and main", () => {
  const pullRequest = rulesets[1].ruleset.rules.find((rule) => rule.type === "pull_request");
  assert.ok(pullRequest);
  assert.deepEqual(pullRequest.parameters.allowed_merge_methods, ["merge"]);
});

test("requires the current GitHub Actions checks", () => {
  for (const { file, ruleset } of rulesets) {
    assert.ok(Array.isArray(ruleset.rules), file);
    const checks = ruleset.rules.find((rule) => rule.type === "required_status_checks");
    assert.ok(checks, file);
    assert.equal(checks.parameters.strict_required_status_checks_policy, true, file);
    assert.deepEqual(checks.parameters.required_status_checks, [
      { context: "commitlint", integration_id: 15368 },
      { context: "project-tests", integration_id: 15368 },
    ], file);
  }
});

test("blocks force pushes and branch deletion", () => {
  for (const { file, ruleset } of rulesets) {
    assert.ok(Array.isArray(ruleset.rules), file);
    assert.ok(ruleset.rules.some((rule) => rule.type === "non_fast_forward"), file);
    assert.ok(ruleset.rules.some((rule) => rule.type === "deletion"), file);
  }
});
