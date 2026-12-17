import "server-only";

import { join } from "node:path";

import type { JobStatus } from "../../generated/prisma/enums";
import { storeDocument } from "../storage/adapter";
import { getJob } from "./repository";
import { transitionJob } from "./service";

/** Default workspace directory for raw files. */
const DEFAULT_WORKSPACE_DIR = "/data";

/** The full happy-path status sequence from RECEIVED to STORING. */
const STATUS_PATH: readonly JobStatus[] = [
    "PREPROCESSING",
    "WAITING_FOR_READING",
    "READING",
    "WAITING_FOR_CLASSIFICATION",
    "CLASSIFYING",
    "READY_FOR_STORAGE",
    "STORING",
];

/**
 * Result of a pipeline run.
 *
 * @property jobId - The job that was processed.
 * @property ok - Whether the pipeline completed successfully.
 * @property destination - The NAS destination when successful.
 * @property reason - The failure reason when not successful.
 */
export interface PipelineResult {
    destination?: string;
    jobId: string;
    ok: boolean;
    reason?: string;
}

/**
 * Resolves the workspace directory from the environment.
 *
 * @returns The absolute workspace directory path.
 */
function resolveWorkspaceDir(): string {
    const configured = process.env.WORKSPACE_DIR?.trim();
    return configured && configured.length > 0 ? configured : DEFAULT_WORKSPACE_DIR;
}

/**
 * Resolves the originalRef of the page associated with a job by
 * querying the database directly.
 *
 * @param jobId - The job whose page reference is needed.
 * @returns The workspace-relative path of the raw file.
 * @throws If the job has no associated document or page, or if the
 *         database is not configured.
 */
async function defaultResolveOriginalRef(jobId: string): Promise<string> {
    const { PrismaClient } = await import("../../generated/prisma/client");
    const { PrismaPg } = await import("@prisma/adapter-pg");

    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL must be configured");
    }

    const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString }),
    });

    try {
        const job = await prisma.job.findUnique({
            where: { id: jobId },
            include: {
                document: {
                    include: { pages: true },
                },
            },
        });

        if (!job?.document) {
            throw new Error(`Job ${jobId} has no document`);
        }

        const page = job.document.pages[0];
        if (!page) {
            throw new Error(`Document for job ${jobId} has no pages`);
        }

        return page.originalRef;
    } finally {
        await prisma.$disconnect();
    }
}

/**
 * Active resolver for the original page reference.
 *
 * Tests replace this with a fake to avoid a live Prisma connection.
 */
let resolveOriginalRef: (jobId: string) => Promise<string> =
    defaultResolveOriginalRef;

/**
 * Overrides the original reference resolver (test seam).
 *
 * @param resolver - The resolver to use, or null to restore the default.
 */
export function setOriginalRefResolver(
    resolver: ((jobId: string) => Promise<string>) | null,
): void {
    resolveOriginalRef = resolver ?? defaultResolveOriginalRef;
}

/**
 * Drives a job through the processing state machine to COMPLETED.
 *
 * The pipeline walks the job from its current status through all
 * intermediate states until it reaches STORING, where the actual
 * document storage happens. If storage succeeds the job is marked
 * COMPLETED; if it fails the job is marked FAILED with a reason.
 *
 * The state machine path is:
 *   RECEIVED → PREPROCESSING → WAITING_FOR_READING → READING
 *   → WAITING_FOR_CLASSIFICATION → CLASSIFYING → READY_FOR_STORAGE
 *   → STORING → COMPLETED
 *
 * Any stage can transition to FAILED. FAILED can be retried via
 * `retryJob` which re-arms the job at the given stage.
 *
 * @param jobId - The job to process.
 * @returns The pipeline result.
 * @throws If the job does not exist or is already in a terminal state.
 */
export async function runPipeline(jobId: string): Promise<PipelineResult> {
    const job = await getJob(jobId);

    if (job.status === "COMPLETED" || job.status === "READY_FOR_DOWNLOAD") {
        throw new Error(`Job ${jobId} is already in a terminal state`);
    }

    // Walk the job through the remaining states to STORING.
    const currentIndex = STATUS_PATH.indexOf(job.status);
    const startFrom = currentIndex >= 0 ? currentIndex : 0;

    for (let i = startFrom; i < STATUS_PATH.length; i++) {
        const target = STATUS_PATH[i];
        if (target === job.status) {
            continue;
        }
        await transitionJob(jobId, target);
    }

    // The job is now in STORING. Perform the actual document storage.
    const documentId = job.documentId;

    if (!documentId) {
        await transitionJob(jobId, "FAILED", "Job has no associated document");
        return { jobId, ok: false, reason: "Job has no associated document" };
    }

    const originalRef = await resolveOriginalRef(jobId);
    const workspaceDir = resolveWorkspaceDir();
    const sourcePath = join(workspaceDir, ...originalRef.split("/"));
    const destinationRef = `${job.sessionId}/${documentId}/page-001.pdf`;

    const storageResult = await storeDocument(sourcePath, destinationRef);

    if (storageResult.status === "ok") {
        await transitionJob(jobId, "COMPLETED");
        return {
            destination: storageResult.destination,
            jobId,
            ok: true,
        };
    }

    const reason =
        storageResult.status === "not_configured"
            ? "Storage root is not configured"
            : storageResult.reason;

    await transitionJob(jobId, "FAILED", reason);
    return { jobId, ok: false, reason };
}
