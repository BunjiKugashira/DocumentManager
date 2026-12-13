# Repository Root

This area contains the repository-wide material and establishes its
top-level boundaries.

## What belongs here?

Fundamental guidelines, setup guidance, and components that apply to the entire
template.

## What does not belong here?

Project-specific content from individual repositories and content unrelated to
the template or collaboration on it.

## When is a subdirectory needed?

When content forms a distinct domain or organizational area that must be
clearly separated from the other content.

## Navigation

- [Project README](.github/README.md)

## Repository areas

Local contribution checks are organized under [commit hooks](.husky/README.md).

The [Visual Studio Code integration](.vscode/README.md) supports a shared
editor setup.

The [GitHub integration](.github/README.md) includes
[workflows](.github/workflows/README.md) for automated repository checks and
[pull request changelog automation](.github/pr-changelog/README.md),
[release automation](.github/release/README.md), as well as
[rulesets](.github/rulesets/README.md) for branch protection.

The [contribution guidelines](contribution-guidelines/README.md) define the
shared rules for contributors.

Optional [project templates](templates/README.md) include a
[Docker starting point](templates/docker/) and its
[GitHub integration](templates/docker/.github/), including
[workflow templates](templates/docker/.github/workflows/). The
[React starting point](templates/react/) includes an
[application area](templates/react/src/) with a
[user interface and server functionality](templates/react/src/app/), plus
[shared application logic](templates/react/src/lib/). Its
[database area](templates/react/prisma/) and
[GitHub integration](templates/react/.github/) with
[workflow templates](templates/react/.github/workflows/) complement its
[Visual Studio Code integration](templates/react/.vscode/). The
[.NET starting point](templates/dotnet/) includes an
[application area](templates/dotnet/src/) with an
[API](templates/dotnet/src/Project.Api/), a
[test area](templates/dotnet/tests/) with
[API tests](templates/dotnet/tests/Project.Api.Tests/), and
[GitHub integration](templates/dotnet/.github/) with
[workflow templates](templates/dotnet/.github/workflows/), plus
[Visual Studio Code integration](templates/dotnet/.vscode/).

For a new project, follow the [repository setup guide](repository-setup.md)
and track remaining work in the [project setup roadmap](project-setup-roadmap.md).
