"use server";

import { createIngestion } from "@/lib/queue/ingestion";
import { createTestWorkspaceEntry } from "@/lib/queue/workspace";
import {
    getPendingCount,
    getWatcherState,
    triggerIntake,
    type WatcherState,
} from "@/lib/scan-intake/watcher";

/** Result returned to the client after a test document is created. */
export interface CreateTestDocumentResult {
    jobId?: string;
    sessionId?: string;
    status: "ok" | "error";
}

/** A snapshot of the scan folder and its persistent watcher. */
export interface ScanFolderStatus {
    pendingCount: number;
    status: "ok" | "error";
    watcher: WatcherState;
}

/** The result of a manually triggered intake pass. */
export interface IngestNowResult {
    ok: boolean;
    reason: string | null;
    status: "ok" | "error";
}

/**
 * Creates a synthetic test document: a raw file is written to the persistent
 * workspace, then the ingestion (session, document, page, job) is persisted
 * atomically. Raw data and status are only adopted after safe persistence.
 *
 * @param title - The human-readable title of the test document.
 * @returns A strict status shape for the client to validate.
 */
export async function createTestDocument(
    title: string,
): Promise<CreateTestDocumentResult> {
    try {
        const entry = await createTestWorkspaceEntry(title);

        const ingestion = await createIngestion(
            {
                originalRef: entry.originalRef,
                pageNumber: 1,
                source: "UPLOAD",
                sourcePageCount: entry.sourcePageCount,
                title,
                mode: "BROWSER",
            },
            "PREPROCESSING",
        );

        return {
            status: "ok",
            jobId: ingestion.jobId,
            sessionId: ingestion.sessionId,
        };
    } catch (error) {
        console.error("Test document creation failed", error);
        return { status: "error" };
    }
}

/** A watcher state in which nothing has been observed yet. */
function idleWatcherState(): WatcherState {
    return {
        lastIngestAt: null,
        lastIngestOk: null,
        lastIngestReason: null,
        processedCount: 0,
        running: false,
    };
}

/**
 * Returns a snapshot of the scan folder: the current pending file count and
 * the state of the persistent watcher.
 *
 * @returns A strict shape for the client to validate.
 */
export async function getScanFolderStatus(): Promise<ScanFolderStatus> {
    try {
        const [pendingCount, watcher] = await Promise.all([
            getPendingCount(),
            Promise.resolve(getWatcherState()),
        ]);

        return { pendingCount, status: "ok", watcher };
    } catch (error) {
        console.error("Scan folder status failed", error);
        return { pendingCount: 0, status: "error", watcher: idleWatcherState() };
    }
}

/**
 * Manually triggers a single intake pass over the scan folder, driving the
 * full pipeline for every pending file. The Grundregel is preserved: a file is
 * only removed from the scan folder after its NAS persist succeeded, so a
 * failure keeps the source available for the next attempt.
 *
 * @returns A strict shape for the client to validate.
 */
export async function ingestNow(): Promise<IngestNowResult> {
    try {
        const state = await triggerIntake();
        return {
            ok: state.lastIngestOk !== false,
            reason: state.lastIngestReason,
            status: "ok",
        };
    } catch (error) {
        console.error("Ingest now failed", error);
        return { ok: false, reason: null, status: "error" };
    }
}
