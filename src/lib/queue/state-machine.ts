import type { JobStatus } from "../../generated/prisma/enums";

/** Terminal job statuses from which no further transition is possible. */
const TERMINAL_STATUSES: ReadonlySet<JobStatus> = new Set([
    "COMPLETED",
    "READY_FOR_DOWNLOAD",
]);

/** Allowed transitions from each status. */
const TRANSITIONS: Readonly<Record<JobStatus, readonly JobStatus[]>> = {
    RECEIVED: ["PREPROCESSING", "FAILED"],
    PREPROCESSING: ["WAITING_FOR_READING", "FAILED"],
    WAITING_FOR_READING: ["READING", "FAILED"],
    READING: ["WAITING_FOR_CLASSIFICATION", "FAILED"],
    WAITING_FOR_CLASSIFICATION: ["CLASSIFYING", "FAILED"],
    CLASSIFYING: ["READY_FOR_STORAGE", "NEEDS_REVIEW", "FAILED"],
    READY_FOR_STORAGE: ["STORING", "FAILED"],
    NEEDS_REVIEW: ["STORING", "FAILED"],
    STORING: ["COMPLETED", "READY_FOR_DOWNLOAD", "FAILED"],
    COMPLETED: [],
    READY_FOR_DOWNLOAD: [],
    FAILED: [
        "RECEIVED",
        "PREPROCESSING",
        "WAITING_FOR_READING",
        "READING",
        "WAITING_FOR_CLASSIFICATION",
        "CLASSIFYING",
        "READY_FOR_STORAGE",
        "NEEDS_REVIEW",
        "STORING",
    ],
};

/**
 * Checks whether a job can transition from one status to another.
 *
 * @param from - The current job status.
 * @param to - The target job status.
 * @returns `true` when the transition is allowed.
 */
export function canTransition(
    from: JobStatus,
    to: JobStatus,
): boolean {
    return TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Returns all statuses reachable in one step from the given status.
 *
 * @param from - The current job status.
 * @returns An array of allowed next statuses (empty for terminal states).
 */
export function allowedNext(from: JobStatus): JobStatus[] {
    return [...(TRANSITIONS[from] ?? [])];
}

/**
 * Determines whether a job status is terminal (no further transitions).
 *
 * @param status - The job status to check.
 * @returns `true` when the job has reached a final state.
 */
export function isTerminal(status: JobStatus): boolean {
    return TERMINAL_STATUSES.has(status);
}

/**
 * Returns the next status after a stage completes successfully.
 *
 * @param stage - The job stage that just completed.
 * @param success - Whether the stage completed without error.
 * @returns The next job status.
 * @throws If the stage does not map to a valid status.
 */
export function nextStatusForStage(
    stage: "PREPROCESSING" | "READING" | "CLASSIFICATION" | "STORING",
    success: boolean,
): JobStatus {
    if (!success) {
        return "FAILED";
    }
    switch (stage) {
        case "PREPROCESSING":
            return "WAITING_FOR_READING";
        case "READING":
            return "WAITING_FOR_CLASSIFICATION";
        case "CLASSIFICATION":
            return "READY_FOR_STORAGE";
        case "STORING":
            return "COMPLETED";
    }
}
