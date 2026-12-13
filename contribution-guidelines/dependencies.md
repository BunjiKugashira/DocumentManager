# Dependencies and Deprecations Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

Do not use deprecated functions or APIs. When an existing use is discovered,
replace it with an appropriate supported implementation.

Prefer official packages over writing equivalent functionality yourself when
suitable packages are available. When a suitable package exists for an API,
use it instead of implementing direct API calls; prefer the official package
when one is available. Keep API access inside a facade as required by the
[API architecture guideline](api-architecture.md).

Do not assume that a required version of a library or other software is
already installed on a contributor's system. When a specific version is
required, use project tooling to install or select it automatically where
possible. If automatic enforcement is not possible, document the version
requirement in the project documentation and explain how to satisfy it in a
setup guide. Keep these instructions current when requirements change.

Use the latest compatible versions of packages whenever possible. Do not keep
an older version unnecessarily. When compatibility requires an older version,
comment on the constraint at or near the version declaration and document
which compatibility issue requires it. Reassess the constraint when the
relevant dependencies or runtimes change.
