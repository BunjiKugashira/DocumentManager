# Directory Structure Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

## Directory descriptions

Every directory belonging to the repository, including the root directory,
must have a `README.md`. This also applies to newly created subdirectories.
The description must be kept up to date when the directory's purpose or
boundaries change.

Exception: copied template directories may omit a `README.md` where it would
overwrite an existing project directory description. Document each such
exception, its purpose, and its boundaries in the templates area's
`README.md`.

The `README.md` describes:

- the directory's domain or organizational purpose;
- what kinds of content may be placed there;
- what kinds of content may not be placed there;
- when a subdirectory must be created for content.

The description documents the domain and establishes clear architectural
boundaries. It is not technical documentation of the contents and contains no
references to specific files or functions, including as links or examples.
The navigation links required below, links to the repository setup guide and
roadmap, and the template exception documentation are exceptions.

The project README at `.github/README.md` also serves as the repository's
public overview. It may describe the project as a whole in addition to
documenting the purpose and boundaries of its own directory.

## Navigation

Every `README.md` contains relative links:

- to the `README.md` of the parent directory;
- to the project README at `.github/README.md`;
- to the `README.md` files of all subdirectories, including nested
  subdirectories.

For a template subdirectory that omits its `README.md` under the exception
above, link to the directory instead.

Present each subdirectory link with a brief description of its role, rather
than only as an unannotated navigation entry. Do not duplicate the linked
description's contents.

At the project root, omit the link to the parent directory. In the project
README, omit the link to itself. If a directory has no subdirectories, omit
their links. If the parent directory and project README links have the same
target, include both.

Keep the links up to date when creating, moving, or removing directories,
including in the affected parent directories. Relative paths minimize the
adjustments needed when moving directories.

## Subdirectories

A subdirectory must be created when content forms a distinct domain or
organizational area that must be clearly separated from the other content.
The parent directory's description defines when this applies in its context.
The new subdirectory also needs its own description.
