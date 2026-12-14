# Library Utilities

This directory contains shared domain logic and helpers used across the
application.

## What belongs here?

Locale and translation catalogs, cookie management, preference persistence,
theme resolution, database health checks, and other cross-cutting utilities
along with their colocated tests.

## What does not belong here?

UI components, route-specific page logic, or generated code.

## When is a subdirectory needed?

When a group of utilities forms a distinct domain (e.g. a domain service
layer) that must be clearly separated from the other shared helpers.

## Navigation

- [Parent directory](../README.md)
- [Project README](../../.github/README.md)
