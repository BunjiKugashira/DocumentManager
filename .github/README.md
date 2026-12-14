# AI-Assisted Scanner

This repository contains the development of a local document management
application focused on scanner-driven workflows. It turns captured pages into
ordered, understood and correctly archived documents while remaining usable
without an open browser.

The primary target is a permanently running Mini-PC with a Canon MAXIFY MB5150,
PostgreSQL and an optional Ollama AI host on a separately powered gaming PC.
The implementation also provides import, camera and browser export paths through
the same processing pipeline.

## Collaboration and code quality

The [contribution guidelines](../contribution-guidelines/README.md) are
mandatory for people and AI agents alike. They define how to organize and
document code, maintain directory boundaries, write tests, handle dependencies
and secrets, and record justified exceptions. English is the development
language; each project records the languages used by its application and
user-facing messages.

The template encourages focused changes and test-driven development. Local
commit checks and pull request checks enforce Conventional Commit messages.
Changes are made on working branches and reviewed through pull requests rather
than committed directly to protected branches.

## Automated collaboration and releases

GitHub workflows check contributions and maintain a changelog in pull request
descriptions. Importable rulesets provide branch protection, including
required checks. The release workflow publishes a release when a change is
merged into `main`. Pull requests into `develop` receive an automatic version
increment on their working branch; not every version is released. Repository
administrators must configure the necessary GitHub App and protection settings
before relying on these workflows.

The initial test check covers the repository automation; projects must add
their own application tests and adapt their checks as they grow. Automation
supports the guidelines but does not replace human review or project-specific
security decisions.

## Product documentation

- [Project documentation](../project-documentation/README.md)
- [Implementation roadmap](../project-documentation/ROADMAP.md)
- [Architecture](../project-documentation/architecture.md)
- [Scanner workflow](../project-documentation/document-scan.md)
- [AI evaluation](../project-documentation/ai-evaluation.md)
- [Document storage](../project-documentation/document-storage.md)
- [Web UI](../project-documentation/ui.md)
- [Open decisions](../project-documentation/open-decisions.md)

## Repository setup

Follow the [repository setup guide](../repository-setup.md) and
[project setup roadmap](../project-setup-roadmap.md). The mandatory
[contribution guidelines](../contribution-guidelines/README.md) apply to all
implementation and documentation work.

## About this directory

This area contains repository-wide integration with GitHub.

## What belongs here?

Configuration and automation for repository workflows on GitHub.

## What does not belong here?

Application functionality, project-specific domain content, and automation
unrelated to GitHub.

## When is a subdirectory needed?

When an integration area has a distinct responsibility that needs to be
clearly separated from other GitHub-related content.

## Navigation

- [Parent directory](../README.md)

## Subdirectories

The [workflows](workflows/README.md) coordinate automated repository checks.

The [pull request changelog automation](pr-changelog/README.md) maintains
change summaries for contributions.

The [release automation](release/README.md) validates and publishes releases.

The [rulesets](rulesets/README.md) define importable branch protections.
