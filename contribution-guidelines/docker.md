# Docker Guideline

This guideline applies to projects that use Docker and is mandatory for all
contributions, whether created by people or AI agents. Projects that do not use
Docker do not need a Dockerfile or Docker workflows.

## Dockerfile

Structure Dockerfiles as multi-stage builds with `common`, `develop`, and
`production` stages:

- `common` contains as much as practical of what both other stages need.
- `develop` provides the application with hot reload whenever practical.
- `production` builds an image containing only what is needed in production,
  keeping it as small as practical.

Each runnable target must have an effective Dockerfile `HEALTHCHECK` that
checks the application's health. It may be inherited from `common` or defined
per stage.

## CI and release

Pull request CI must build both the `develop` and `production` targets and
report failures. Require both build checks on protected target branches.

Publish production images to GitHub Container Registry by default when a
GitHub release is published. If another image host is selected during project
setup, configure the release workflow for that host instead. Use the root
package version as the image version.

The [optional Docker templates](../templates/docker-setup.md) provide a
starting point. Adapt them to the application before enabling the workflows.
