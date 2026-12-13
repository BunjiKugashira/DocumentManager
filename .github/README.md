# Repository Template for Collaboration with AI Agents

This repository is a reusable starting point for creating GitHub projects
where developers and AI agents work together under the same expectations.
It brings contribution rules, repository automation, and optional application
starters together so a new project can begin with clear boundaries and a
consistent development workflow.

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

## Optional starting points

The [optional templates](../templates/README.md) provide Docker integration,
a React and Next.js application with PostgreSQL, and a .NET database API.
They are starting points rather than mandatory components. Teams can choose
the pieces they need, merge overlapping configuration, and adapt them to the
project's architecture, languages, and deployment requirements.

## Creating a project

Create a repository from this template, then follow the
[repository setup guide](../repository-setup.md) and
[project setup roadmap](../project-setup-roadmap.md). Adapt this project
description, directory boundaries, protections, and optional templates to the
new project. The setup guide explains the prerequisites and administrator
configuration needed for local checks, pull requests, and releases.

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
