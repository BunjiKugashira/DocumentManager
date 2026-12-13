# Development Environment Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

## Extensions

Record every Visual Studio Code extension required for the project in the
`recommendations` array of `.vscode/extensions.json`, using its
`publisher.extension` identifier. This includes extensions needed for project
test frameworks, linters, and other development tools.

Keep the list up to date when project tooling or its extension requirements
change. An empty list is appropriate when no Visual Studio Code extensions
are required. The list recommends extensions in Visual Studio Code; it does
not install them or replace the project's tool dependencies.

## Application launch

The application must be startable through a shared Visual Studio Code launch
configuration in `.vscode/launch.json`. Add the appropriate configuration
when the application is introduced and keep it working as the application and
its startup requirements change. An empty configuration list is appropriate
only while the project has no application to launch.

## Tests

Project tests must be discoverable and runnable through the Visual Studio Code
Testing tab. When tests are introduced, configure the appropriate test
integration and list any required extensions as described above. Verify that
the tests appear in the Testing tab and can be run there, and keep the
integration working as the project changes.

Use `.vscode/tasks.json` for shared tasks where needed. Tasks alone do not
provide Testing tab integration. The task list may remain empty when no shared
tasks are needed.
