"use strict";

const { execFileSync } = require("node:child_process");
const { readBasePackage } = require("./release.cjs");
const { validatePullRequestVersion } = require("./version.cjs");

async function main() {
  const { BASE_SHA: base, HEAD_SHA: head } = process.env;
  if (![base, head].every((sha) => typeof sha === "string" && /^[0-9a-f]{40,64}$/i.test(sha))) {
    throw new Error("Valid base and head commit SHAs are required.");
  }
  execFileSync("git", ["merge-base", base, head], { stdio: "pipe" });
  const messages = execFileSync("git", ["log", "--no-merges", "--format=%B%x00", `${base}..${head}`], {
    encoding: "utf8",
  }).split("\0").map((message) => message.trim()).filter(Boolean);
  const current = JSON.parse(execFileSync("git", ["show", `${head}:package.json`], { encoding: "utf8" }));
  const lock = JSON.parse(execFileSync("git", ["show", `${head}:package-lock.json`], { encoding: "utf8" }));
  const version = await validatePullRequestVersion(readBasePackage(base), current, lock, messages);
  console.log(`Validated develop version ${version}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
