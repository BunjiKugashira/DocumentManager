# Secrets Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

Secrets must never be committed to the repository, including in source code,
configuration, tests, documentation, or commit history. Do not expose secrets
in logs or other shared output.

Avoid storing secrets in `.env` files whenever possible. Use a secrets manager,
such as 1Password CLI, to retrieve secrets when needed for local development.
For CI and releases, use the platform's secret management facilities or an
appropriate secrets manager.

If a local `.env` file containing secrets is unavoidable, keep it out of
version control and restrict access to it. Ignore rules alone do not prevent
secrets from being committed, so check changes before committing. If a secret
is exposed, revoke or rotate it promptly; removing it from a later commit does
not remove it from history.

## AI agents

AI agents must never read secrets or attempt to retrieve them from environment
variables, files, secrets managers, or other sources. They must not run tools
or commands that would expose secret values to them.

If an AI agent becomes aware of a secret by any means, it must promptly inform
the developer so the secret can be rotated. The notification must not include
the secret value.
