# Code Organization Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents. Apply the relevant parts according to the constructs supported
by the programming language.

Place imports at the beginning of a code file whenever possible and sort them
alphabetically. Arrange the remaining declarations in the following order:

1. Constants.
2. Fields.
3. Constructors.
4. Functions and methods.

Within constants, fields, and functions or methods, place public elements
before private elements. Within each visibility category, group elements by
domain responsibility and sort them alphabetically within each group. Apply
the applicable ordering within each relevant scope, such as a module or class.

Where language requirements or program behavior prevent this ordering, follow
the [deviation guideline](deviations.md) to mark and justify the exception.

## Function responsibility and complexity

Keep functions focused on one responsibility and avoid excessive length or
complexity. If describing a function's purpose takes more than one or two
sentences, consider splitting it into focused functions. Configure the linter
to enforce a maximum function complexity where the tooling supports it.
