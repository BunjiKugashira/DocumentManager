import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../generated/prisma/client";
import type { JobStage, JobStatus } from "../../generated/prisma/enums";

/** A job row as returned by the persistence layer. */
export interface JobRecord {
    attempts: number;
    documentId: string | null;
    errorReason: string | null;
    id: string;
    sessionId: string;
    stage: JobStage;
    status: JobStatus;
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
 * Runs a function with a temporary Prisma client and always disconnects it.
 *
 * @param run - The database operation to perform.
 * @returns The value produced by the operation.
 */
async function withClient<T>(
    run: (prisma: PrismaClient) => Promise<T>,
): Promise<T> {
    const prisma = createClient();
    try {
        return await run(prisma);
    } finally {
        await prisma.$disconnect();
    }
}

/**
 * Creates a job row in RECEIVED status and returns it.
 *
 * @param sessionId - The session the job belongs to.
 * @param stage - The initial processing stage.
 * @param documentId - Optional document the job processes.
 * @returns The persisted job record.
 * @throws If the session does not exist (foreign key violation).
 */
export async function createJob(
    sessionId: string,
    stage: string,
    documentId?: string,
): Promise<JobRecord> {
    return withClient(async (prisma) => {
        const job = await prisma.job.create({
            data: {
                sessionId,
                stage: stage as JobStage,
                status: "RECEIVED",
                documentId: documentId ?? null,
            },
        });
        return job;
    });
}

/**
 * Lists every job belonging to a session, newest first.
 *
 * @param sessionId - The session to list jobs for.
 * @returns All job records for the session.
 */
export async function listJobs(sessionId: string): Promise<JobRecord[]> {
    return withClient(async (prisma) => {
        return prisma.job.findMany({
            where: { sessionId },
            orderBy: { createdAt: "desc" },
        });
    });
}

/**
 * Lists every job across all sessions, newest first.
 *
 * @returns All job records in the queue.
 */
export async function listAllJobs(): Promise<JobRecord[]> {
    return withClient(async (prisma) => {
        return prisma.job.findMany({
            orderBy: { createdAt: "desc" },
        });
    });
}

/**
 * Reads a single job by ID.
 *
 * @param jobId - The job to fetch.
 * @returns The job record.
 * @throws If the job does not exist.
 */
export async function getJob(jobId: string): Promise<JobRecord> {
    return withClient(async (prisma) => {
        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job) {
            throw new Error(`Job ${jobId} does not exist`);
        }
        return job;
    });
}

/**
 * Applies a status change to a job, storing the error reason when failing.
 *
 * @param jobId - The job to update.
 * @param status - The new status.
 * @param errorReason - Error message, set when failing or `null` otherwise.
 * @returns The updated job record.
 */
export async function updateJobStatus(
    jobId: string,
    status: JobStatus,
    errorReason: string | null,
): Promise<JobRecord> {
    return withClient(async (prisma) => {
        const completed = status === "COMPLETED" || status === "READY_FOR_DOWNLOAD";
        return prisma.job.update({
            where: { id: jobId },
            data: {
                status,
                errorReason,
                completedAt: completed ? new Date() : undefined,
            },
        });
    });
}

/**
 * Re-arms a failed job for a new attempt at the given stage.
 *
 * @param jobId - The job to retry.
 * @param stage - The stage to restart at.
 * @returns The updated job record with attempts incremented.
 * @throws If the job does not exist.
 */
export async function resetForRetry(
    jobId: string,
    stage: string,
): Promise<JobRecord> {
    return withClient(async (prisma) => {
        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job) {
            throw new Error(`Job ${jobId} does not exist`);
        }
        return prisma.job.update({
            where: { id: jobId },
            data: {
                stage: stage as JobStage,
                status: "RECEIVED",
                attempts: job.attempts + 1,
                errorReason: null,
                startedAt: undefined,
                completedAt: null,
            },
        });
    });
}
