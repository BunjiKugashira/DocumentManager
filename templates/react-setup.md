# Setting Up React

This optional starter uses Next.js (React), TypeScript, Tailwind CSS, Prisma
with PostgreSQL, and Zod. Return to the [template overview](README.md) or the
[project overview](../.github/README.md).

1. Select the project's Node.js version with nvm as described in the
   [repository setup guide](../repository-setup.md#nodejs-setup). Review
   the destination before copying: the template replaces the existing
   `.github/workflows/tests.yml` with an application test workflow and
   supplies application, TypeScript, Prisma, PostCSS, ESLint, Vitest, and
   VS Code configuration. It replaces `.vscode/extensions.json` and
   `.vscode/launch.json`. Merge existing recommendations and launch
   configurations instead of overwriting needed project-specific content.
   In particular, merge both lists when using the React and .NET templates
   together; their test workflows must also be combined.

   ```sh
   cp -rf templates/react/. .
   ```

   If merging is necessary, copy individual files or preserve and merge the
   existing files instead of running this command unchanged.

   The copied directories deliberately contain no `README.md`. Create or update
   the project directory descriptions and navigation as required by the
   [directory guideline](../contribution-guidelines/directory-structure.md).
2. The template does not replace `package.json` or its lockfile. Review any
   existing scripts and merge the following where needed; these commands
   replace scripts with the same names but leave the package name, version,
   `prepare` script, and unrelated dependencies intact:

   ```sh
   npm pkg set 'scripts.dev=next dev' \
     'scripts.build=npm run prisma:generate && next build' \
     'scripts.start=next start' \
     'scripts.prisma:generate=prisma generate' \
     'scripts.lint=eslint . --max-warnings=0' \
     'scripts.typecheck=tsc --noEmit' \
     'scripts.test=vitest run'
   # Prisma 7's client and adapter must match its generator.
   npm install next@latest react@latest react-dom@latest zod@latest \
     @prisma/client@^7 @prisma/adapter-pg@^7 pg@latest server-only@latest
   # Prisma 8 removes the generator; TypeScript 7 exceeds the linter's peer range.
   # Node 24 types match the supported Node 24 runtime.
   npm install --save-dev prisma@^7 'typescript@>=6.0.0 <6.1.0' @types/node@^24 \
     @types/react@latest @types/react-dom@latest @types/pg@latest \
     @tailwindcss/postcss@latest tailwindcss@latest postcss@latest \
     vitest@latest jsdom@latest @testing-library/react@latest @testing-library/dom@latest \
     @playwright/test@latest \
     eslint@latest @eslint/js@latest @next/eslint-plugin-next@latest \
     eslint-plugin-react-hooks@latest eslint-plugin-simple-import-sort@latest \
     typescript-eslint@latest
   ```

   Commit the resulting package and lockfile changes. Keep the root package
   version as the [version source of truth](../contribution-guidelines/versioning.md).
   Prisma 8 replaces the client generation command used by this starter;
   migrate the integration before upgrading. The TypeScript range follows the
   current `typescript-eslint` peer dependency, which excludes TypeScript 7.
   Revisit these constraints, the Node types, dependency advisories, and
   compatibility as versions change.
3. Add `.next/`, `src/generated/`, and `*.tsbuildinfo` to the project's
   `.gitignore`, preserving its existing entries. Generate the Prisma client:

   ```sh
   npm run prisma:generate
   ```

   Client generation and builds do not need a database connection. The starter
   schema has no application models; define the project's models and create
   and apply migrations before implementing persistent business data.
4. Configure `DATABASE_URL` for the application process using a secret manager
   or the deployment platform's secret facilities. Do not commit credentials.
   The [secrets guideline](../contribution-guidelines/secrets.md) prohibits
   AI agents from retrieving or reading secrets. Start the application with the
   configured environment:

   ```sh
   npm run dev
   ```

   Open `http://localhost:3000` and use **Check database**. The server-only
   Prisma client runs a read-only PostgreSQL query through a server function;
   the UI validates its result with Zod. The unauthenticated server function
   reveals database availability and can be invoked independently of the UI:
   restrict or replace it if that is inappropriate for the project. Its
   generic errors intentionally omit connection details.

   The starter application language is English. Record the project's actual
   application languages in its documentation and adapt the interface and
   `html` language when choosing other languages.
5. Open the project root in VS Code and install the recommended Vitest and
   ESLint extensions; recommendations do not install extensions automatically.
   Use the copied **Start Next.js** launch configuration. Ensure the launched
   process receives its database configuration securely, without placing
   values in the shared launch configuration. Verify launch and that the
   Vitest extension discovers and runs the tests in the VS Code Testing tab.
6. Run the checks locally:

   ```sh
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

   ESLint checks import and class-member ordering and limits cyclomatic
   complexity to 10; domain grouping and declaration ordering still require
   review. The Vitest tests cover the UI and server function with test doubles.
   The copied `project-tests` workflow
   also runs the repository automation tests, validates versions for pull
   requests targeting `develop` or `main`, and builds and starts the
   application against a disposable PostgreSQL service, checking the database
   interaction through a Chromium browser. It installs Chromium and its system
   dependencies for that check. Its trust authentication is only for
   the isolated CI service, never a production database. Keep `project-tests`
   required on protected branches, and verify in GitHub that both failing
   tests and lint violations block merging. Adapt the smoke test when replacing
   the starter page or server function.
