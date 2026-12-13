# Commit Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

## Working branches

Never create commits directly on `develop`, `master`, or `main`. Create commits
on a working branch with a descriptive name and an appropriate purpose prefix,
such as `feature/`, `bugfix/`, `chore/`, or `docs/`. Integrate changes into
those branches through a pull request.

Automation must also create changes on a separate, appropriately prefixed
branch and use a pull request.

## Commit scope

Each commit should represent one coherent functional change. One commit means
one functional change: if the changes to be committed contain multiple
distinct functional changes, split them into separate commits.

AI agents may interpret a request to commit as permission to create multiple
commits when necessary to follow this rule.

## Commit messages

Every commit message must follow the
[Conventional Commits specification](https://www.conventionalcommits.org/en/).
This includes commits created locally and commits contributed through pull
requests.
