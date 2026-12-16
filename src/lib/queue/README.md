# Queue Core

This directory implements the persistent ingestion and job core for the
AI-assisted scanner. It models the job lifecycle as an explicit state machine,
exposes a thin service layer with queue counting and retry semantics, and
persists jobs through a Prisma-backed repository.

## What belongs here?

The job state machine, the queue service (snapshot counting, status
transitions, retries), the persistence repository, and their colocated tests.

## What does not belong here?

UI components, route-specific server actions, or the Prisma client
configuration itself.

## Modules

- `state-machine.ts` — Allowed status transitions, terminal detection, and
  stage-to-status mapping. Pure logic, fully unit-tested.
- `service.ts` — Queue business logic: creating jobs, building the queue
  snapshot with separate active/waiting/failed counts, validating and
  applying status transitions, and re-arming failed jobs for retry.
- `repository.ts` — Server-only Prisma data access for job rows.

## Navigation

- [Parent directory](../README.md)
- [Project README](../../../.github/README.md)
