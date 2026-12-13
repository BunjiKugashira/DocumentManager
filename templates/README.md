# Optional Project Templates

This area contains reusable starting points for optional project capabilities.

## What belongs here?

Adaptable templates for capabilities that are not required by every project.

## What does not belong here?

Project-specific implementations or mandatory contribution rules.

## When is a subdirectory needed?

Create a subdirectory when templates support a distinct capability that should
be separated from other optional capabilities.

## Navigation

- [Parent directory](../README.md)
- [Project README](../.github/README.md)

## Template areas

The [Docker templates](docker/) support projects that use containers;
their [GitHub integration](docker/.github/) includes
[workflow templates](docker/.github/workflows/).

## Copying templates

Templates must be prepared for copying into a project without overwriting
existing files unless replacing them is necessary for the template. Review
destination files before copying and follow the template's setup instructions.

The Docker template directory, its `.github` directory, and that directory's
subdirectories deliberately omit `README.md` files: copying them would
overwrite existing project directory descriptions. This is an exception to
the directory description rule. The Docker template contains only container
and GitHub automation templates, not application code or project-specific
settings. Create a subdirectory when a distinct responsibility requires
separation.

The [Docker setup guide](docker-setup.md) is kept outside the copied directory.

The React starter was copied into this project and is no longer retained as a
separate template directory. The Docker starter remains available for adapting
container infrastructure.
