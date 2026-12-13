# Setting Up a New GitHub Repository

This guide covers creating a project from this template, installing the local
commit checks, and protecting the default branch. The
[contribution guidelines](contribution-guidelines/) apply to the new project.
Use the [project setup roadmap](project-setup-roadmap.md) to track the
remaining setup work. Return to the [project overview](.github/README.md).

## Prerequisites

- Access to this template and permission to create a repository in the chosen
  personal account or organization.
- Administrator access to the new repository to configure its settings.
- Git, the GitHub CLI, and nvm for Node.js, as described below.
- A GitHub plan and repository visibility that support the desired branch
  protection features. Organization policies can also restrict settings.

The template's files must be present on its default branch, and the repository
must be marked as a template on GitHub. If **Use this template** is not
available, ask a template administrator to enable **Settings > General >
Template repository** and publish the template first.

## Create and prepare the repository

1. On the template's GitHub page, select **Use this template > Create a new
   repository**.
2. Select the owner, enter a repository name and optional description, and
   choose the visibility. Leave **Include all branches** unchecked: branches
   created from a template have unrelated histories. Select **Create repository
   from template**.
3. Check the new repository's default branch under **Settings > General** and
   choose the branch that should receive ordinary protected changes. Releases
   are published from `main`, even if the default branch is different. Ensure
   `main` exists and is protected before introducing the release workflow.
4. Clone the new repository, substituting its owner and name:

   ```sh
   gh repo clone OWNER/REPOSITORY
   cd REPOSITORY
   ```

   Follow the [Node.js setup](#nodejs-setup) and run `npm ci` to install
   dependencies and configure the local commit-message hook. Each contributor
   must do this after cloning.
5. Adapt the project description and directory boundaries to the new project.
   Record the application language or languages in the project documentation
   when the project has an application. Configure its Visual Studio Code
   launch configuration when the application is introduced, and configure
   Testing tab integration when tests are added. Review the license and any
   other project-specific settings before publishing.
6. Create a descriptively named working branch with a suitable prefix, stage
   the setup changes, and commit them using a Conventional Commit message.
   Never commit directly on `develop`, `master`, or `main`. For example:

   ```sh
   git switch -c chore/repository-setup
   # Stage the intended setup changes.
   git commit -m "chore: configure repository"
   git push -u origin chore/repository-setup
   ```

   Open a pull request targeting the default branch. Do not merge it yet.

When setting up the project linter, configure it to enforce the
[code organization guideline](contribution-guidelines/code-organization.md)
and a maximum function complexity wherever the language and tooling support
them. Follow the
[deviation guideline](contribution-guidelines/deviations.md) for necessary
exceptions.

## Node.js setup

The required Node.js version is specified in `.nvmrc` and in the root
`package.json` engines field. Install [nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
and follow its instructions to load it in your shell. On Windows, use a
supported Unix-like environment such as WSL. From the repository root, run:

```sh
nvm install
nvm use
node --version
npm ci
```

`nvm install` installs and selects the version in `.nvmrc`; `nvm use` selects
it in the current shell. Run `nvm use` again in new shells before using Node.js
or npm. nvm does not switch versions automatically unless separately
configured. The version check should match `.nvmrc`. The repository's npm
configuration rejects installations with a Node.js version that does not
match the declared engine. GitHub Actions uses the same `.nvmrc` file.

When updating Node.js, keep `.nvmrc`, the package and lockfile engine fields,
the setup instructions, and any dependent template requirements consistent.
Review compatibility and run the project's checks with the new version.

## Pull request changelogs

Once the changelog workflow and its supporting code are on the default
branch, it adds a `Changelog` section to pull request descriptions and refreshes
it when a pull request is opened, reopened, updated with commits, or edited.
Each entry is a commit subject, including maintenance commits; it is not an
AI-generated summary or the release changelog. GitHub App-created release
pull requests are handled in the same way.

The text between `<!-- pr-changelog:start -->` and
`<!-- pr-changelog:end -->` is managed automatically. Keep manual descriptions
outside those markers. If the markers are incomplete, duplicated, or reversed,
the workflow fails rather than replacing content. Fix the markers or remove
both and rerun the workflow. The workflow can also be started manually with a
pull request number to update an existing pull request or retry a failed run.
It reads the current description immediately before updating it, but a
simultaneous manual edit can still be overwritten; avoid editing while the
workflow is running. Base-branch changes alone do not trigger an update.
Events created by another workflow's `GITHUB_TOKEN` may not trigger this
workflow; use a GitHub App token for such automation or run it manually.

The workflow uses the GitHub-provided token with pull request write access for
the changelog. For version updates it uses a read-only GitHub-provided token
and a separate GitHub App token with contents write access. It checks out only
the trusted default branch, never pull request code. It reads pull request
files as data and installs trusted default-branch dependencies with lifecycle
scripts disabled. Keep the workflow, its dependencies, and the default branch
trusted. The test
workflow runs on pull request code with read-only permissions. Verify the
changelog workflow in GitHub with a pull request and another commit after
setup, including a fork if the project accepts fork contributions.
Organization policies may restrict workflows or token permissions.

For a public repository, GitHub blocks `pull_request_target` by default. To
enable this workflow, a repository administrator must create an active policy
under **Settings > Actions > Policies**:

1. Target only `.github/workflows/pull-request-changelog.yml`.
2. Add an event restriction allowing `pull_request_target` and
   `workflow_dispatch`. Leave unrelated workflows outside this policy.
3. Check that applicable organization or enterprise policies also allow these
   events. If actor restrictions are used, allow the intended contributors and
   automation accounts.

Review the workflow and its default-branch dependencies before allowing the
event. Never execute pull request code or enable unsafe pull request checkout
in this privileged workflow. After creating the policy, verify an actual
pull request event; a manually dispatched run does not verify that event.
See [GitHub's Actions policy guidance](https://docs.github.com/en/actions/how-tos/administer/control-workflow-execution)
and [security guidance](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target).

Run the automation tests locally with `npm run test:pr-changelog`. For VS Code
test discovery, install the recommended Node.js testing extension. These tests
run in the required `project-tests` check alongside any application tests.
Run the release, version, and ruleset tests with
`node --test .github/release/release.test.cjs .github/release/version.test.cjs .github/rulesets/rulesets.test.cjs`.

For projects using Docker, follow the
[Docker setup guide](templates/docker-setup.md) to adapt the optional
templates and require both Docker build checks. Projects without Docker do
not need these workflows.

## Configure develop versions and main releases

Every merge into `main` publishes a GitHub release and a `v<version>` tag for
the merged commit, with GitHub-generated release notes. The workflow does not
publish the private npm package or create a release pull request.

The root `package.json` version is the source of truth; see the
[versioning guideline](contribution-guidelines/versioning.md). For a pull
request into `develop`, the automation calculates the next version from the
current `develop` version and all non-merge commits in the pull request:
breaking changes take precedence and increment the major version; otherwise
features increment the minor version; all other changes increment the patch
version. Semantic version increments also handle prereleases according to the
`semver` package. The bot commits matching package and lockfile versions to
the pull request's working branch. It does not create a release. The required
`project-tests` check rejects an incorrect version or inconsistent lockfile.

The version is recalculated when the pull request is opened, reopened, edited,
or receives commits. An already correct version does not generate another
commit. A `develop` update alone does not trigger recalculation: update the
working branch from `develop` when required, then wait for the automation and
checks. Resolve any version-file merge conflicts on the working branch first.
If a race or API error makes the update fail, rerun the failed workflow.
Its app-generated commit triggers fresh pull request checks.

The bot never writes to forks or to `develop`, `main`, or `master`. For a fork,
the contributor must update both version fields in the root package lockfile
and the package version manually to the value reported by `project-tests`.
The version-update job reports an error for a fork, even when the contributor
has updated the version manually; the required checks still validate it.
For changes originating on a protected branch, create a working branch and
merge the protected branch into it, then use that branch for the pull request.
The app must not bypass branch protection. Other protected branches are also
subject to their configured rules.

The automation runs from the trusted default branch, which must contain the
workflow, its code, and its dependencies. When introducing it, it cannot
update its own pull request until that default branch already contains it.
If `develop` is not the default branch, it becomes active only after the
change also reaches the default branch. Set the introductory pull request's
version manually according to its commits and update the lockfile before
merging. For example, for a feature with no breaking changes:

```sh
npm version minor --no-git-tag-version
```

For pull requests into `main`, the required `project-tests` check rejects an
unchanged version, an inconsistent lockfile, and an existing release tag.
On the first pull request to a `main` branch without a package, the existing
project version can be used if its tag does not exist. Keep the development
branch's version in sync with `main` through a pull request using a merge
commit, so the shared branch history is preserved. Changes targeting other
branches do not require a version increment.

Before the first merge to `main`, a repository administrator must:

1. [Register a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app)
   with repository permission **Contents: read and write**. Disable the
   webhook if it is not needed.
2. Install the app on the new repository. Do not grant it permission to bypass
   branch protection. Restrict its installation to the intended repositories.
3. Generate an app private key. Under **Settings > Secrets and variables >
   Actions**, add the app's client ID as the repository variable
   `RELEASE_APP_CLIENT_ID` and its private key as the repository secret
   `RELEASE_APP_PRIVATE_KEY`. The administrator must handle the key directly;
   never share it with an AI agent or commit it.

The workflow uses a short-lived app installation token so the resulting
release can trigger other workflows, such as Docker image publication.
Missing or incorrect app configuration causes the workflow to fail. If
publication fails, rerun the failed workflow for the original commit after
correcting the problem; an existing tag must point to that same commit.
The workflow does not overwrite a tag pointing elsewhere.

Verify that an ordinary pull request into `develop` receives the expected
version commit and fresh checks, and that concurrent or stale pull requests
cannot merge with the wrong version. If accepting forks, verify the manual
fork flow. Verify that an unchanged or already tagged version blocks a pull
request to `main`, and that its merge creates the expected tag and GitHub
release. Protect both branches and verify the required checks before relying
on this process.

## Make the required checks available

1. Ensure GitHub Actions is enabled in **Settings > Actions > General** and
   that the included workflow is permitted by any organization policies.
2. On the setup pull request, wait for the **Commit messages** workflow's
   `commitlint` job and the **Tests** workflow's `project-tests` job to finish
   successfully. If either does not run, inspect the Actions logs and
   repository or organization Actions settings.
3. The test job initially runs the repository automation tests. When introducing
   application tests, add them before merging, preserving the existing tests,
   job name, and required check. Follow
   the [continuous integration guideline](contribution-guidelines/continuous-integration.md).
4. If a check is not yet available when configuring branch protection, wait
   for its run to complete, then refresh the settings page. The job must have
   run before GitHub can offer it as a required check.

## Protect the default branch

Import both [develop](.github/rulesets/develop.json) and
[master/main](.github/rulesets/master-and-main.json) rulesets from
**Settings > Rules > Rulesets > New ruleset > Import a ruleset**. Review each
import and select **Create**. They also apply if a named branch is created
later. Adapt the targets if the project uses another protected default branch.
See [GitHub's ruleset documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository#importing-a-ruleset)
for availability and current instructions.

For an existing repository, update the corresponding active rulesets instead
of leaving older overlapping rulesets in force. GitHub applies all applicable
rulesets, so conflicting merge-method restrictions can block pull requests.

The rulesets require a pull request, the `commitlint` and `project-tests`
checks from GitHub Actions, and an up-to-date branch. `develop` allows merge
commits and rebase merging; `master` and `main` require merge commits. They
block force pushes and branch deletion, and contain no bypass actors. They do
not require review approval; configure approvals according to the project's
review process. Under **Settings > General > Pull Requests**, enable both
**Allow merge commits** and **Allow rebase merging**.

Use **Create a merge commit** for releases and when bringing `main` back into
`develop`; rebasing between these branches creates different commit identities
and breaks their shared ancestry. Rebase remains available for ordinary
working-branch pull requests into `develop`. Give merge commits a Conventional
Commit message, as required by the commit guideline; the commit check skips
merge commits and does not validate their messages. If branch histories have
already diverged, resolve any conflicts carefully in a working branch and
merge the reconciliation through a pull request before the next release.

GitHub requires explicitly named checks; add any new required CI checks to
both rulesets. GitHub may consider skipped or neutral checks successful, so
do not skip required jobs. Adapt the GitHub Actions integration ID if using a
different GitHub installation, and verify the check names and sources after
import. Classic branch protection and organization rulesets can impose
additional restrictions.

Rulesets reject direct remote updates; they cannot prevent local commits or
verify that a working branch's name is meaningful. Contributors must still
follow the [commit guideline](contribution-guidelines/commits.md). A repository
administrator can change or disable rulesets, so protect ruleset management
permissions.

## Verify the setup

1. Confirm the rulesets target the intended branches, have no bypass actors,
   and list `commitlint` and `project-tests` as required checks. Confirm pull
   requests cannot merge until the required checks succeed and any configured
   review requirements are met.
2. Test the local checker with a valid and an invalid message:

   ```sh
   printf 'feat: add feature\n' | npx --no-install commitlint
   printf 'invalid message\n' | npx --no-install commitlint
   ```

   The first command must succeed and the second must report an error.
3. Before merging the setup pull request, verify that a direct push to the
   protected branch is rejected. Use an approved, disposable test commit: if
   the push unexpectedly succeeds, it will become part of the branch history.
   Stop and correct the protection before proceeding.
4. To test the server-side failure path, open a separate test pull request with
   an invalid commit message, confirm `commitlint` fails and merging is
   blocked, then close the test pull request without merging it.
5. Once the setup pull request passes all requirements, use **Create a merge
   commit** for `main` or `master`. For `develop`, use either **Create a merge
   commit** or **Rebase and merge**.

When application tests are added, also verify on an unmerged
pull request that a failing test blocks merging and that the required test
check succeeds after the failure is corrected.

The local hook can be bypassed and the workflow runs on pull requests, not on
every push to every branch. Rulesets enforce the checks only for their target
branches. Protect each branch that needs this guarantee and avoid
bypass permissions. GitHub's initial commit created from a template predates
these checks; they do not retroactively validate existing history.
