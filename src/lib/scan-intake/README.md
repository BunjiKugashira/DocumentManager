# scan-intake

This directory contains the folder-based document intake for the
headless scan workflow (Roadmap Point 3: *Scan-Ordner → NAS*). A separate
ScanServer delivers finished documents into a shared, mounted folder; this
module takes over from the folder onward.

## What belongs here

- `intake.ts` – claims files out of the scan folder into the app workspace
  and persists the `SCAN` / `HEADLESS` ingestion.
- `watcher.ts` – the persistent recursive folder watcher that detects new
  files and triggers intake passes (Roadmap Point 4).
- The test files for the above.

## What does not belong here

- Scanning, SANE, or any scanner hardware/driver handling – that lives on
  the ScanServer, outside this application.
- Storage, queue, and pipeline logic – see the sibling `storage` and `queue`
  directories.
- Server actions and UI – see `src/app/scan` and `src/app/queue`.

## Data flow

```
scan folder (SCAN_INPUT_DIR)
  → claimFile()        moves one file into WORKSPACE_DIR/<sessionId>/page-001.raw
  → createIngestion()  persists Session + Document + Page + Job (SCAN/HEADLESS)
  → runPipeline()      walks the state machine to STORING
  → storeDocument()    durably writes the document onto the NAS root
  → COMPLETED          (source file is already out of the scan folder)
```

## Invariants (see project-documentation)

- **Grundregel** – a file leaves the scan folder only when it can be
  processed further. If the database write fails, the file is moved back.
- **No local fallback** – storage failures never trigger a local write.
- **No parallel intake** – the watcher serializes intake passes so the same
  file is never claimed twice.
- **Restart-safe** – an initial intake pass runs on startup, so a file
  placed while the app was down is still picked up.

## Navigation

- [storage README](../storage/README.md)
- [queue README](../queue/README.md)
- [document storage spec](../../../project-documentation/document-storage.md)
- [document scan spec](../../../project-documentation/document-scan.md)
