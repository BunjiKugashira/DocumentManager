# Application Routes

This directory contains the Next.js App Router pages and layouts.

## What belongs here?

Route-level page components, layout definitions, route-specific server
actions, and route-level styles.

## What does not belong here?

Shared components (see `../components/`), shared domain logic (see `../lib/`),
and generated code.

## When is a subdirectory needed?

Each route path requires its own subdirectory containing a `page.tsx` (or
`layout.tsx`). A subdirectory must not be created for non-route content.

## Navigation

- [Parent directory](../README.md)
- [Project README](../../.github/README.md)
- [Scan](scan/README.md) — Document scan workflow
- [Queue](queue/README.md) — Processing queue
- [Settings](settings/README.md) — Language, theme, and cookie consent
