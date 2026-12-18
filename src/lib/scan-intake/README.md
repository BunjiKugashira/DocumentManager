# scan-intake

This directory contains the folder-based document intake for the
headless scan workflow (Roadmap Point 3: *Scan-Ordner → NAS*). A separate
ScanServer delivers finished documents into a shared, mounted folder; this
module takes over from the folder onward.

## What belongs here

- `intake.ts` – copies files from the scan folder into the app workspace,
  persists the `SCAN` / `HEADLESS` ingestion and drives the job to the NAS,
  removing the source only after successful persistence.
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
  → copyToWorkspace()    copies one file into WORKSPACE_DIR/<sessionId>/page-001.raw
                         (the scan file is kept as the source of truth)
  → createIngestion()    persists Session + Document + Page + Job (SCAN/HEADLESS)
  → runPipeline()        walks the state machine to STORING
  → storeDocument()      durably writes the document onto the NAS root
  → on success           workspace copy removed AND scan file removed
  → on failure           workspace copy removed, scan file KEPT for retry
```

## Invariants (see project-documentation)

- **Grundregel** – the scan source file is removed only once the document
  has been persisted to the NAS. On any failure (database or storage) the
  source file is left in the scan folder so the next pass can retry it.
- **No local fallback** – storage failures never trigger a local write.
- **No parallel intake** – the watcher serializes intake passes (an
  in-flight guard) so the same file is never ingested twice at once.
- **Restart-safe** – an initial intake pass runs on startup, so a file
  placed while the app was down is still picked up.
- **Headless** – the watcher is started by the server at boot
  (`src/instrumentation.ts`), independent of any open browser, so a document
  dropped into the scan folder is picked up automatically (Roadmap Point 4).

## Navigation

- [storage README](../storage/README.md)
- [queue README](../queue/README.md)
- [document storage spec](../../../project-documentation/document-storage.md)
- [document scan spec](../../../project-documentation/document-scan.md)
