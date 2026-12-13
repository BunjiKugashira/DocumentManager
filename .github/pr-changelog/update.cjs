"use strict";

const START = "<!-- pr-changelog:start -->";
const END = "<!-- pr-changelog:end -->";
const COMMITS_QUERY = `
  query PullRequestCommits($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
    repository(owner: $owner, name: $repo) {
      pullRequest(number: $number) {
        headRefOid
        baseRefOid
        commits(first: 100, after: $cursor) {
          nodes { commit { messageHeadline } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }
`;

/**
 * Format commit subjects as Markdown code spans.
 * @param {string[]} headlines Single-line commit subjects.
 * @returns {string} A Markdown list, or an explicit empty-list message.
 * @throws {Error} If a subject is not a single-line string.
 */
function formatChangelog(headlines) {
  if (headlines.length === 0) return "No commits.";
  return headlines.map((headline) => {
    if (typeof headline !== "string" || /[\r\n]/.test(headline)) {
      throw new Error("Invalid commit headline.");
    }
    const runs = headline.match(/`+/g) || [];
    const fence = "`".repeat(runs.reduce((length, run) => Math.max(length, run.length), 0) + 1);
    return `- ${fence} ${headline} ${fence}`;
  }).join("\n");
}

/**
 * Add or replace the generated section without changing surrounding text.
 * @param {string} body The current pull request description.
 * @param {string[]} headlines Single-line commit subjects in pull request order.
 * @returns {string} The updated pull request description.
 * @throws {Error} If markers are incomplete, duplicated, or out of order.
 */
function replaceChangelog(body, headlines) {
  const starts = [...body.matchAll(/^<!-- pr-changelog:start -->\r?$/gm)];
  const ends = [...body.matchAll(/^<!-- pr-changelog:end -->\r?$/gm)];
  const section = `${START}\n## Changelog\n\n${formatChangelog(headlines)}\n${END}`;
  if (starts.length === 0 && ends.length === 0) {
    return body ? `${body}\n\n${section}` : section;
  }
  if (starts.length !== 1 || ends.length !== 1 || starts[0].index >= ends[0].index) {
    throw new Error("Invalid pull request changelog markers.");
  }
  return body.slice(0, starts[0].index) + section +
    body.slice(ends[0].index + ends[0][0].length);
}

/**
 * Update a pull request using all its current commit subjects.
 * @param {object} github Authenticated GitHub client with GraphQL and REST APIs.
 * @param {string} owner Repository owner.
 * @param {string} repo Repository name.
 * @param {number} number Pull request number.
 * @returns {Promise<void>} Resolves after updating, or if no update is needed.
 * @throws {Error} If the API fails, returns invalid data, or the PR changes.
 */
async function updatePullRequest(github, owner, repo, number) {
  const snapshot = await fetchCommits(github, owner, repo, number);
  const response = await github.rest.pulls.get({ owner, repo, pull_number: number });
  const pull = response?.data;
  if (typeof pull?.head?.sha !== "string" || typeof pull?.base?.sha !== "string" ||
      (pull.body !== null && typeof pull.body !== "string")) {
    throw new Error("Invalid pull request response.");
  }
  if (pull.head.sha !== snapshot.head || pull.base.sha !== snapshot.base) {
    throw new Error("Pull request changed while fetching commits; rerun the workflow.");
  }
  const body = pull.body ?? "";
  const updated = replaceChangelog(body, snapshot.headlines);
  if (updated !== body) {
    await github.rest.pulls.update({ owner, repo, pull_number: number, body: updated });
  }
}

async function fetchCommits(github, owner, repo, number) {
  const headlines = [];
  const cursors = new Set();
  let cursor = null;
  let head;
  let base;
  do {
    const result = await github.graphql(COMMITS_QUERY, { owner, repo, number, cursor });
    const pull = validateCommitPage(result);
    if (head !== undefined && (head !== pull.headRefOid || base !== pull.baseRefOid)) {
      throw new Error("Pull request changed while fetching commits; rerun the workflow.");
    }
    head = pull.headRefOid;
    base = pull.baseRefOid;
    headlines.push(...readHeadlines(pull.commits.nodes));
    cursor = nextCursor(pull.commits.pageInfo, cursors);
  } while (cursor !== null);
  return { head, base, headlines };
}

function nextCursor(pageInfo, cursors) {
  if (!pageInfo.hasNextPage) return null;
  const cursor = pageInfo.endCursor;
  if (typeof cursor !== "string" || cursor.length === 0 || cursors.has(cursor)) {
    throw new Error("Invalid pull request commit pagination.");
  }
  cursors.add(cursor);
  return cursor;
}

function readHeadlines(nodes) {
  return nodes.map((node) => {
    const headline = node?.commit?.messageHeadline;
    if (typeof headline !== "string" || /[\r\n]/.test(headline)) {
      throw new Error("Invalid commit headline.");
    }
    return headline;
  });
}

function validateCommitPage(result) {
  const pull = result?.repository?.pullRequest;
  const commits = pull?.commits;
  if (typeof pull?.headRefOid !== "string" || typeof pull?.baseRefOid !== "string" ||
      !Array.isArray(commits?.nodes) || typeof commits.pageInfo?.hasNextPage !== "boolean") {
    throw new Error("Invalid pull request commit response.");
  }
  return pull;
}

module.exports = { formatChangelog, replaceChangelog, updatePullRequest };
