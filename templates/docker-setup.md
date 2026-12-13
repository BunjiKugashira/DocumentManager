# Setting Up Docker

Use these templates only for projects that use Docker. Return to the
[template overview](README.md) or the [project overview](../.github/README.md).

1. Review existing destination files first; overwrite them only when necessary
   for the template. From the project root, copy the template contents,
   including hidden files and directories:

   ```sh
   cp -rf templates/docker/. .
   ```

   The workflow templates already reside under `.github/workflows/`.
2. Adapt the Dockerfile to the application. Choose an appropriate base image,
   add shared dependencies to `common`, implement hot reload in `develop`, and
   add only production requirements to `production`. Replace the placeholder
   health check with a real application check and remove the deliberate build
   failure only after implementing the stages. Review `.dockerignore` for the
   project; it does not guarantee all secrets are excluded from the build
   context.
3. Build and verify both targets locally. Start each image and verify its
   application behavior and health check, including hot reload for `develop`.

   ```sh
   docker build --target develop -t project-develop .
   docker build --target production -t project-production .
   ```

4. Open a pull request and verify that both `docker-build-develop` and
   `docker-build-production` checks run. Configure both as required checks on
   every protected target branch, following the
   [repository setup guide](../repository-setup.md#protect-the-default-branch).
   Confirm that a failed build blocks merging.
5. By default, the publication workflow builds the `production` target from
   the published GitHub release tag and pushes it to
   `ghcr.io/<owner>/<repository>` with the root package version as the image
   tag. Ensure GitHub Packages is available, the workflow has permission to
   write packages, and the package's visibility is appropriate. The project
   version must be a Docker-compatible semantic version; build metadata
   containing `+` is not supported by this template.
6. If the project specifies another image host, adapt the publication
   workflow, authentication, and permissions before enabling it. Follow the
   [secrets guideline](../contribution-guidelines/secrets.md). Verify the
   release workflow publishes the intended image to the selected host.

The checked-in Dockerfile is intentionally incomplete and fails its build.
The workflow templates are inactive until copied into `.github/workflows/`.
