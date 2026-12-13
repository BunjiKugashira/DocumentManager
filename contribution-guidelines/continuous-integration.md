# Continuous Integration Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

## Required test check

Every pull request targeting a protected branch must pass the project's tests
before it can be merged. Add new test suites to the `project-tests` GitHub
Actions job, preserving existing tests. Keep that job required on every
protected target branch. Do this before merging the change that introduces
the tests.

The workflow must install the project's required dependencies and run the
tests in a clean environment. A test failure, setup failure, or failure to
discover the expected tests must make the check fail. Once tests exist, do not
use a success-shaped placeholder or ignore failures. Do not skip the required
test job based on changed paths or pull request content. Keep its name stable
and unique so branch protection identifies the intended check.

Keep the workflow and required check current as the test suite or protected
branches change. Use the least permissions needed by the workflow.

## Initial template

The initial `project-tests` job runs the pull request changelog, release
automation, version automation, and branch ruleset tests. It also checks
develop versions for pull requests targeting `develop` and release versions
for pull requests targeting `main`. It does not provide evidence that a project's
application is tested. Add application tests as soon as an application is
introduced. The existing commit message check does not substitute for tests.
