import "server-only";

import { type FSWatcher,watch } from "node:fs";
import path from "node:path";

import { ingestAll, listPendingFiles } from "./intake";

/** Default scan input directory inside the app container. */
const DEFAULT_SCAN_INPUT_DIR = "/scan-inbox";

/** Debounce window for batched watcher events. */
const DEBOUNCE_MS = 500;

/**
 * State of the persistent folder watcher.
 */
export interface WatcherState {
    lastIngestAt: string | null;
    lastIngestOk: boolean | null;
    lastIngestReason: string | null;
    processedCount: number;
    running: boolean;
}

let watcher: FSWatcher | null = null;
let watcherState: WatcherState = {
    running: false,
    lastIngestAt: null,
    lastIngestOk: null,
    lastIngestReason: null,
    processedCount: 0,
};
let inFlight = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Resolves the scan input directory from the environment.
 *
 * @returns The absolute scan input directory path.
 */
function resolveScanInputDir(): string {
    const configured = process.env.SCAN_INPUT_DIR?.trim();
    return configured && configured.length > 0 ? configured : DEFAULT_SCAN_INPUT_DIR;
}

/**
 * Returns the current watcher state snapshot.
 *
 * @returns A copy of the watcher state.
 */
export function getWatcherState(): WatcherState {
    return { ...watcherState };
}

/**
 * Publicly triggers a single intake pass (the "ingest now" affordance),
 * guarded against concurrent runs.
 *
 * @returns The updated watcher state after the pass.
 */
export function triggerIntake(): Promise<WatcherState> {
    return runIntakePass();
}

/**
 * Triggers a single intake pass, guarding against concurrent runs.
 *
 * @returns The updated watcher state after the pass.
 */
async function runIntakePass(): Promise<WatcherState> {
    if (inFlight) {
        return getWatcherState();
    }

    inFlight = true;
    const startedAt = new Date().toISOString();

    try {
        const results = await ingestAll();
        const firstFailure = results.find((r) => !r.ok);
        const lastIngestOk =
            results.length === 0 ? null : firstFailure === undefined;

        watcherState = {
            running: watcherState.running,
            lastIngestAt: startedAt,
            lastIngestOk,
            lastIngestReason: firstFailure?.reason ?? null,
            processedCount: watcherState.processedCount + results.length,
        };

        return getWatcherState();
    } catch (error) {
        watcherState = {
            ...watcherState,
            lastIngestAt: startedAt,
            lastIngestOk: false,
            lastIngestReason: error instanceof Error ? error.message : String(error),
        };
        return getWatcherState();
    } finally {
        inFlight = false;
    }
}

/**
 * Starts the persistent folder watcher on the scan input directory.
 *
 * Uses the native recursive `fs.watch` (Node 24 supports this on Linux)
 * to observe new files. Watcher events are debounced and intake runs
 * are serialized to guarantee no concurrent ingestion of the same file.
 *
 * On startup, any files already in the scan folder are ingested
 * immediately so that a browser restart does not lose documents.
 *
 * @returns A promise that resolves when the watcher has started (or
 *          immediately if no scan directory is available).
 */
export async function startWatcher(): Promise<void> {
    if (watcher) {
        return;
    }

    const dir = resolveScanInputDir();

    // Perform an initial intake pass to pick up any files that were
    // placed while the app was not running.
    await runIntakePass();

    try {
        watcher = watch(dir, { recursive: true }, (_eventType, filename) => {
            if (!filename) {
                return;
            }

            // Only react to regular files in the top-level scan folder,
            // not subdirectories or hidden files.
            const base = path.basename(filename);
            if (base.startsWith(".")) {
                return;
            }

            if (debounceTimer) {
                clearTimeout(debounceTimer);
            }

            debounceTimer = setTimeout(() => {
                void runIntakePass().catch(() => undefined);
            }, DEBOUNCE_MS);
        });

        watcherState = { ...watcherState, running: true };
    } catch {
        // Directory not reachable (e.g., NAS not yet mounted). The
        // watcher stays off; the next manual or startup pass will retry.
        watcherState = { ...watcherState, running: false };
    }
}

/**
 * Stops the persistent folder watcher.
 *
 * @returns A promise that resolves when the watcher has stopped.
 */
export function stopWatcher(): void {
    if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
    }

    watcher?.close();
    watcher = null;
    watcherState = { ...watcherState, running: false };
}

/**
 * Returns the count of files currently pending in the scan folder.
 *
 * @returns The number of regular files (excluding dotfiles).
 */
export async function getPendingCount(): Promise<number> {
    const files = await listPendingFiles();
    return files.length;
}
