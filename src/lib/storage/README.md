# Filesystem Storage

This directory implements the document storage adapter that writes final
documents into the administratively configured, container-mounted NAS
archive root (`STORAGE_ROOT`).

## What belongs here?

The storage adapter (availability check, safe write, collision handling,
path validation), its configuration, and its colocated tests.

## What does not belong here?

The ingestion queue, scan-folder intake, UI components, or route-specific
server actions.

## Modules

- `adapter.ts` — Availability check, safe atomic write into the mounted
  archive root, collision detection, and server-side path validation.

## Invariants

- A NAS mount failure must never be silently substituted by a local
  fallback directory.
- Existing targets are never overwritten without an explicit plan.
- Source removal is handled outside this adapter (input → persistence
  rule).

## Navigation

- [Parent directory](../README.md)
- [Project README](../../../.github/README.md)
