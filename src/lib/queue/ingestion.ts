import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../generated/prisma/client";
import type { IngestionMode, IngestionSource, JobStage } from "../../generated/prisma/enums";

/**
 * Input describing a newly ingested document page.
 *
 * @property originalRef - Persistent workspace-relative path of the raw file.
 * @property title - Optional human-readable title for the document.
 * @property pageNumber - Optional 1-based page number within the source.
 * @property sourcePageCount - Total number of pages in the source document.
 * @property source - The ingestion source (SCAN, UPLOAD, CAMERA).
 * @property mode - The ingestion mode (INTERACTIVE, HEADLESS, BROWSER, BATCH).
 */
export interface IngestionInput {
    mode: IngestionMode;
    originalRef: string;
    pageNumber?: number;
    source: IngestionSource;
    sourcePageCount?: number;
    title?: string;
}

/**
 * Output of a successfully persisted ingestion.
 *
 * @property sessionId - The session that groups this ingestion.
 * @property pageId - The page row created for the raw file.
 * @property documentId - The document row created for the ingestion.
 * @property jobId - The job row created to drive processing.
 */
export interface IngestionResult {
    documentId: string;
    jobId: string;
    pageId: string;
    sessionId: string;
}

/**
 * Builds a Prisma client bound to the configured database.
 *
 * @returns A connected Prisma client instance.
 * @throws If `DATABASE_URL` is not configured.
 */
function createClient(): PrismaClient {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL must be configured");
    }
    return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

/**
 * Atomically persists a new ingestion: session, page, document, and job.
 *
 * The whole group is created in a single transaction, so either all four
 * rows exist or none do. The job is created in `RECEIVED` status at the
 * requested stage so a crash can be resumed without losing state.
 *
 * @param input - The ingestion description.
 * @param stage - Optional initial job stage (defaults to `PREPROCESSING`).
 * @returns The IDs of the newly created rows.
 * @throws If any of the four writes fail; nothing is persisted in that case.
 */
export async function createIngestion(
    input: IngestionInput,
    stage: JobStage = "PREPROCESSING",
): Promise<IngestionResult> {
    const prisma = createClient();
    try {
        const result = await prisma.$transaction(async (tx) => {
            const session = await tx.session.create({
                data: {
                    source: input.source,
                    mode: input.mode,
                },
            });

            const document = await tx.document.create({
                data: {
                    sessionId: session.id,
                    title: input.title ?? null,
                },
            });

            const page = await tx.page.create({
                data: {
                    sessionId: session.id,
                    documentId: document.id,
                    originalRef: input.originalRef,
                    pageNumber: input.pageNumber ?? null,
                },
            });

            const job = await tx.job.create({
                data: {
                    sessionId: session.id,
                    documentId: document.id,
                    stage,
                    status: "RECEIVED",
                },
            });

            return {
                sessionId: session.id,
                pageId: page.id,
                documentId: document.id,
                jobId: job.id,
            };
        });

        return result;
    } finally {
        await prisma.$disconnect();
    }
}
