"use server";

import type { JobStatus } from "@/generated/prisma/enums";
import * as service from "@/lib/queue/service";

/** A single job row shown in the queue listing. */
export interface QueueJobRow {
    attempts: number;
    errorReason: string | null;
    id: string;
    stage: string;
    status: JobStatus;
}

/** A snapshot of the queue with separate waiting/active/failed counts. */
export interface QueueData {
    activeCount: number;
    failedCount: number;
    jobs: QueueJobRow[];
    waitingCount: number;
}

/** Result returned to the client after a retry attempt. */
export interface RetryResult {
    status: "ok" | "error";
}

/**
 * Returns the current queue (all jobs plus counts) for UI rendering.
 *
 * @returns The queue data, or an empty queue when it cannot be read.
 */
export async function getQueueData(): Promise<QueueData> {
    const empty: QueueData = {
        activeCount: 0,
        failedCount: 0,
        jobs: [],
        waitingCount: 0,
    };

    try {
        const snapshot = await service.getGlobalSnapshot();
        return {
            activeCount: snapshot.activeCount,
            failedCount: snapshot.failedCount,
            jobs: snapshot.jobs.map((job) => ({
                attempts: job.attempts,
                errorReason: job.errorReason,
                id: job.id,
                stage: job.stage,
                status: job.status,
            })),
            waitingCount: snapshot.waitingCount,
        };
    } catch (error) {
        console.error("Queue data load failed", error);
        return empty;
    }
}

/**
 * Retries a failed queue job by re-arming it at its current stage.
 *
 * @param jobId - The id of the failed job to retry.
 * @returns A strict status shape for the client to validate.
 */
export async function retryFailedJob(jobId: string): Promise<RetryResult> {
    try {
        const job = await service.getJobDetail(jobId);
        await service.retryJob(job.id, job.stage);
        return { status: "ok" };
    } catch (error) {
        console.error(`Retry of job ${jobId} failed`, error);
        return { status: "error" };
    }
}
