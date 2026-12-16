import type { JobStatus } from "../../generated/prisma/enums";
import * as repository from "./repository";
import { canTransition } from "./state-machine";

/** A job view for queue display. */
export interface QueueJob {
    attempts: number;
    documentId: string | null;
    errorReason: string | null;
    id: string;
    sessionId: string;
    stage: string;
    status: JobStatus;
}

/** A snapshot of the queue with separate waiting/active/failed counts. */
export interface QueueSnapshot {
    activeCount: number;
    failedCount: number;
    jobs: QueueJob[];
    waitingCount: number;
}

/** Statuses where a stage is actively running. */
const ACTIVE_STATUSES: ReadonlySet<JobStatus> = new Set([
    "PREPROCESSING",
    "READING",
    "CLASSIFYING",
    "STORING",
]);

/** Statuses where the job is queued or awaiting the next stage. */
const WAITING_STATUSES: ReadonlySet<JobStatus> = new Set([
    "RECEIVED",
    "WAITING_FOR_READING",
    "WAITING_FOR_CLASSIFICATION",
    "READY_FOR_STORAGE",
    "NEEDS_REVIEW",
]);

/**
 * Creates a new job in RECEIVED status for the given session.
 *
 * @param sessionId - The session the job belongs to.
 * @param stage - The stage the job starts at.
 * @param documentId - Optional document the job processes.
 * @returns The created job.
 * @throws If the session does not exist.
 */
export async function createJob(
    sessionId: string,
    stage: string,
    documentId?: string,
): Promise<QueueJob> {
    return repository.createJob(sessionId, stage, documentId);
}

/** Counts jobs into active, waiting and failed buckets. */
function countJobs(jobs: readonly QueueJob[]): {
    activeCount: number;
    failedCount: number;
    waitingCount: number;
} {
    let activeCount = 0;
    let waitingCount = 0;
    let failedCount = 0;
    for (const job of jobs) {
        if (ACTIVE_STATUSES.has(job.status)) {
            activeCount += 1;
        } else if (WAITING_STATUSES.has(job.status)) {
            waitingCount += 1;
        } else if (job.status === "FAILED") {
            failedCount += 1;
        }
    }
    return { activeCount, failedCount, waitingCount };
}

/**
 * Returns all jobs for a session plus waiting/active/failed counts.
 *
 * @param sessionId - The session to snapshot.
 * @returns The queue snapshot.
 * @throws If the session does not exist.
 */
export async function getQueueSnapshot(
    sessionId: string,
): Promise<QueueSnapshot> {
    const jobs = await repository.listJobs(sessionId);
    return { jobs, ...countJobs(jobs) };
}

/**
 * Returns every job across all sessions plus combined counts.
 *
 * @returns The global queue snapshot.
 * @throws If the queue cannot be read.
 */
export async function getGlobalSnapshot(): Promise<QueueSnapshot> {
    const jobs = await repository.listAllJobs();
    return { jobs, ...countJobs(jobs) };
}

/**
 * Transitions a job to a new status, validating against the state machine.
 *
 * @param jobId - The job to transition.
 * @param status - The target status.
 * @param errorReason - Error message when transitioning to FAILED.
 * @returns The updated job.
 * @throws If the transition is not allowed by the state machine.
 */
export async function transitionJob(
    jobId: string,
    status: JobStatus,
    errorReason?: string,
): Promise<QueueJob> {
    const current = await repository.getJob(jobId);

    if (!canTransition(current.status, status)) {
        throw new Error(
            `Transition ${current.status} -> ${status} is not allowed`,
        );
    }

    const reason = status === "FAILED" ? (errorReason ?? null) : null;
    return repository.updateJobStatus(jobId, status, reason);
}

/**
 * Retries a failed job, restarting it at the given stage.
 *
 * @param jobId - The failed job to retry.
 * @param stage - The stage to restart at.
 * @returns The re-armed job.
 * @throws If the job is not in FAILED status.
 */
export async function retryJob(
    jobId: string,
    stage: string,
): Promise<QueueJob> {
    const current = await repository.getJob(jobId);

    if (current.status !== "FAILED") {
        throw new Error(`Job ${jobId} is not failed and cannot be retried`);
    }

    return repository.resetForRetry(jobId, stage);
}

/**
 * Returns full details for a single job.
 *
 * @param jobId - The job to fetch.
 * @returns The job view.
 * @throws If the job does not exist.
 */
export async function getJobDetail(jobId: string): Promise<QueueJob> {
    return repository.getJob(jobId);
}
