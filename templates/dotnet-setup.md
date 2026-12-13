# Setting Up a .NET Database API

This optional starter uses ASP.NET Core, C#, Entity Framework Core, and
PostgreSQL. Return to the [template overview](README.md) or the
[project overview](../.github/README.md).

1. Install the .NET 11 SDK and select the project's Node.js version using the
   [repository setup guide](../repository-setup.md#nodejs-setup). Review
   existing destination files before copying.
   The template replaces `.github/workflows/tests.yml` with a .NET workflow;
   merge the workflows if the project already has another test suite, such
   as the React template. It also replaces `.vscode/extensions.json`,
   `.vscode/launch.json`, and `.vscode/tasks.json`; merge existing
   recommendations, launch configurations, and tasks instead of overwriting
   needed project-specific content. In particular, merge the recommendations
   and launch configurations when using the React and .NET templates together.
   Review the solution and project paths as well.

   ```sh
   cp -rf templates/dotnet/. .
   ```

   If merging is necessary, copy individual files or preserve and merge the
   existing files instead of running this command unchanged.

   The copied directories deliberately omit `README.md`. Create or update
   project directory descriptions and navigation as required by the
   [directory guideline](../contribution-guidelines/directory-structure.md).
   Add `bin/`, `obj/`, and `TestResults/` to the project's `.gitignore`
   without replacing existing entries.
2. Restore, build, and run tests:

   ```sh
   dotnet restore Project.slnx
   dotnet format Project.slnx --verify-no-changes --no-restore
   dotnet build Project.slnx --no-restore --warnaserror
   dotnet test tests/Project.Api.Tests/Project.Api.Tests.csproj --no-build --no-restore -- RunConfiguration.TreatNoTestsAsError=true
   ```

   The project uses nullable reference types, treats warnings as errors, and
   checks cyclomatic complexity with a maximum of 10. The included tests
   exercise configuration validation and HTTP responses using a test probe.
   The `project-tests` workflow also runs the application against a disposable
   PostgreSQL service, runs the repository automation tests, and validates
   versions for pull requests targeting `develop` or `main`. Its trust
   authentication is for the isolated CI service
   only, not for production. Require that check on protected branches, and
   verify that failed tests, lint, and builds block merging.
3. Configure `ConnectionStrings__Database` for the application process using
   a secret manager or the deployment platform's secret facilities. The
   PostgreSQL connection string must include a host. Do not commit credentials.
   The [secrets guideline](../contribution-guidelines/secrets.md) prohibits
   AI agents from retrieving or reading secrets.

   ```sh
   dotnet run --project src/Project.Api/Project.Api.csproj
   ```

   `GET /health/database` returns `{"status":"ok"}` when Entity Framework Core
   can connect, or HTTP 503 with `{"status":"unavailable"}` otherwise. The
   unauthenticated endpoint reveals database availability; restrict or replace
   it where inappropriate. It does not expose connection details.

   The starter has no application data model. Add the project's entities and
   manage schema changes with EF Core migrations. For a local tool, create a
   tool manifest only if the project does not already have one, and install
   the EF tool matching the project's EF Core major version:

   ```sh
   dotnet new tool-manifest
   dotnet tool install dotnet-ef --version 11.0.0
   dotnet ef migrations add Initial --project src/Project.Api
   dotnet ef database update --project src/Project.Api
   ```

   Generate migrations after defining a model and review them before applying
   them. Both migration commands need database configuration available to the
   process. Do not put credentials in the tool manifest or source control.
4. Open the project root in VS Code and install the recommended C# and C# Dev
   Kit extensions; recommendations do not install extensions automatically.
   The copied **Start .NET API** launch configuration builds the API first.
   Supply database configuration securely to the launched process, not in the
   shared configuration. Verify launch and test discovery and execution in the
   VS Code Testing tab; refresh the tests there if a build is needed for
   discovery.

   The starter's user-facing messages are in English. Record the project's
   actual application languages and adapt those messages if necessary. The
   build reads the root npm package version for .NET assembly and package
   metadata. Node.js and the root `package.json` must be available to each
   build; a missing or NuGet-invalid version fails the build. The root version
   takes precedence over MSBuild `Version` and `PackageVersion` properties;
   other assembly version properties must match it. The package version remains
   the [version source of truth](../contribution-guidelines/versioning.md).
