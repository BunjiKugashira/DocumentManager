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

The [React template](react/) provides a full-stack application starting point.
Its [application area](react/src/) contains the [user interface](react/src/app/),
server functionality, and [shared application logic](react/src/lib/). The
[database area](react/prisma/) describes the data model. Its
[GitHub integration](react/.github/) contains
[workflow templates](react/.github/workflows/).
Its [Visual Studio Code integration](react/.vscode/) supports development
and testing.

The [.NET template](dotnet/) provides a database-backed API starting point.
Its [application area](dotnet/src/) contains the [API](dotnet/src/Project.Api/),
and its [test area](dotnet/tests/) contains
[API tests](dotnet/tests/Project.Api.Tests/). Its
[GitHub integration](dotnet/.github/) contains
[workflow templates](dotnet/.github/workflows/).
Its [Visual Studio Code integration](dotnet/.vscode/) supports development
and testing.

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

The React template and its subdirectories, including `.vscode`, also omit
directory descriptions so they do not overwrite existing project descriptions.
The template contains application, database, test, CI, and shared editor
starting points, not project-specific business features or personal editor
preferences. Separate distinct responsibilities into subdirectories.
The [React setup guide](react-setup.md) is kept outside the copied directory.

The .NET template and its subdirectories, including `.vscode`, omit directory
descriptions for the same reason. The template contains API, database, test,
CI, and shared editor starting points, not project-specific business features
or personal editor preferences. Create subdirectories for distinct
responsibilities. The [.NET setup guide](dotnet-setup.md) is outside the copied
directory.
