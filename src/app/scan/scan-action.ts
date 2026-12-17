"use server";

import { createIngestion } from "@/lib/queue/ingestion";
import { createTestWorkspaceEntry } from "@/lib/queue/workspace";

/** Result returned to the client after a test document is created. */
export interface CreateTestDocumentResult {
    jobId?: string;
    sessionId?: string;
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
