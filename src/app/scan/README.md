# Scan

This route hosts the document scan workflow.

## What belongs here?

The scan page and any scan-specific components or server actions.

## Files

- `page.tsx` — Server component. Fetches the initial scan-folder status and
  hands it to the client presentation.
- `scan-page.tsx` — Client presentation. Renders the scan-folder status
  (pending count, watcher state, last result), the "Ingest now" trigger, and
  the test-document card.
- `test-document-card.tsx` — Client card with an optional title input that
  creates a synthetic document persisted to the queue for practical
  verification.
- `scan-action.ts` — Server actions: `getScanFolderStatus`, `ingestNow`, and
  `createTestDocument`. `createTestDocument` drives the new job through the
  placeholder processing agent (see `src/lib/queue/agent.ts`) so the
  Input → Verarbeitung → Output flow is exercised end to end.
- `scan-page.test.tsx` — Presentation tests for the scan page (jsdom).

## Behavior

The scan page reflects the persistent scan folder managed by the intake
watcher: how many documents are pending, whether the watcher is active, and
the result of the last ingest pass. The "Ingest now" button runs one intake
pass on demand and reports success or the failure reason. Per the project's
core invariant, a document is removed from the scan folder only once it is
persisted to its destination; on failure the document remains in place and the
error is surfaced in the UI.

## What does not belong here?

Shared components and domain logic that are not exclusive to the scan flow.

## Navigation

- [Parent directory](../README.md)
- [Project README](../../../.github/README.md)
