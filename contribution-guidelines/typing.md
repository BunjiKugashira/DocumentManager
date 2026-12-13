# Typing Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents. Apply it wherever the programming language and its tooling support
typing.

## Strict types

Use the strictest practical typing supported by the language and its tooling.
Represent values with precise types that reflect their intended use. Do not
use `any`, `unknown`, or similar workarounds in place of meaningful types.
Do not bypass type checking with unchecked casts or assertions.

## External package boundaries

When an external package returns a weakly typed or untyped object, validate it
immediately at the boundary, before using it or passing it on. Check the
structure and values required by the application at runtime, then convert the
validated result into a strictly typed variable. Do not treat a type annotation
or cast as validation.

If validation fails, report or propagate an explicit error rather than treating
the result as valid.
