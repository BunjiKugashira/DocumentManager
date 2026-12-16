import { beforeEach, describe, expect, it, vi } from "vitest";

import * as repository from "./repository";
import * as service from "./service";

vi.mock("./repository", () => ({
    createJob: vi.fn(),
    listJobs: vi.fn(),
    listAllJobs: vi.fn(),
    getJob: vi.fn(),
    resetForRetry: vi.fn(),
    updateJobStatus: vi.fn(),
}));

/** Builds a job record with the given overrides. */
function job(overrides: Partial<repository.JobRecord> = {}): repository.JobRecord {
    return {
        id: "job-1",
        sessionId: "session-1",
        documentId: null,
        stage: "PREPROCESSING",
        status: "RECEIVED",
        attempts: 0,
        errorReason: null,
        ...overrides,
    };
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe("service.createJob", () => {
    it("delegates to the repository and returns the persisted job", async () => {
        vi.mocked(repository.createJob).mockResolvedValue(
            job({ id: "job-9" }),
        );

        const result = await service.createJob(
            "session-1",
            "PREPROCESSING",
            "doc-1",
        );

        expect(repository.createJob).toHaveBeenCalledWith(
            "session-1",
            "PREPROCESSING",
            "doc-1",
        );
        expect(result.id).toBe("job-9");
        expect(result.status).toBe("RECEIVED");
    });
});

describe("service.getQueueSnapshot", () => {
    it("separates active, waiting and failed jobs in the counts", async () => {
        const jobs: repository.JobRecord[] = [
            job({ id: "a", status: "RECEIVED" }),
            job({ id: "b", status: "PREPROCESSING" }),
            job({ id: "c", status: "WAITING_FOR_READING" }),
            job({ id: "d", status: "READING" }),
            job({ id: "e", status: "CLASSIFYING" }),
            job({ id: "f", status: "STORING" }),
            job({ id: "g", status: "READY_FOR_STORAGE" }),
            job({ id: "h", status: "NEEDS_REVIEW" }),
            job({ id: "i", status: "FAILED" }),
            job({ id: "j", status: "COMPLETED" }),
            job({ id: "k", status: "READY_FOR_DOWNLOAD" }),
        ];
        vi.mocked(repository.listJobs).mockResolvedValue(jobs);

        const snapshot = await service.getQueueSnapshot("session-1");

        // PREPROCESSING, READING, CLASSIFYING, STORING are actively running.
        expect(snapshot.activeCount).toBe(4);
        // RECEIVED, WAITING_FOR_READING, READY_FOR_STORAGE and NEEDS_REVIEW
        // are queue/wait states.
        expect(snapshot.waitingCount).toBe(4);
        expect(snapshot.failedCount).toBe(1);
        // Terminal jobs are listed but in none of the three counters.
        expect(snapshot.jobs).toHaveLength(11);
    });
});

describe("service.getGlobalSnapshot", () => {
    it("lists every job across sessions with combined counts", async () => {
        const jobs: repository.JobRecord[] = [
            job({ id: "a", status: "RECEIVED" }),
            job({ id: "b", status: "READING" }),
            job({ id: "c", status: "NEEDS_REVIEW" }),
            job({ id: "d", status: "FAILED" }),
            job({ id: "e", status: "COMPLETED" }),
        ];
        vi.mocked(repository.listAllJobs).mockResolvedValue(jobs);

        const snapshot = await service.getGlobalSnapshot();

        expect(repository.listAllJobs).toHaveBeenCalledOnce();
        expect(snapshot.jobs).toHaveLength(5);
        expect(snapshot.activeCount).toBe(1);
        expect(snapshot.waitingCount).toBe(2);
        expect(snapshot.failedCount).toBe(1);
    });
});

describe("service.transitionJob", () => {
    it("applies a transition allowed by the state machine", async () => {
        vi.mocked(repository.getJob).mockResolvedValue(
            job({ status: "RECEIVED" }),
        );
        vi.mocked(repository.updateJobStatus).mockResolvedValue(
            job({ status: "PREPROCESSING" }),
        );

        const result = await service.transitionJob("job-1", "PREPROCESSING");

        expect(repository.updateJobStatus).toHaveBeenCalledWith(
            "job-1",
            "PREPROCESSING",
            null,
        );
        expect(result.status).toBe("PREPROCESSING");
    });

    it("records the error reason when a job fails", async () => {
        vi.mocked(repository.getJob).mockResolvedValue(
            job({ status: "READING" }),
        );
        vi.mocked(repository.updateJobStatus).mockResolvedValue(
            job({ status: "FAILED", attempts: 1, errorReason: "OCR failed" }),
        );

        const result = await service.transitionJob(
            "job-1",
            "FAILED",
            "OCR failed",
        );

        expect(repository.updateJobStatus).toHaveBeenCalledWith(
            "job-1",
            "FAILED",
            "OCR failed",
        );
        expect(result.errorReason).toBe("OCR failed");
    });

    it("rejects a transition the state machine disallows", async () => {
        vi.mocked(repository.getJob).mockResolvedValue(
            job({ status: "COMPLETED" }),
        );

        await expect(
            service.transitionJob("job-1", "FAILED"),
        ).rejects.toThrow(/not allowed/);
        expect(repository.updateJobStatus).not.toHaveBeenCalled();
    });
});

describe("service.retryJob", () => {
    it("re-arms a failed job at the requested stage", async () => {
        vi.mocked(repository.getJob).mockResolvedValue(
            job({ status: "FAILED", attempts: 1 }),
        );
        vi.mocked(repository.resetForRetry).mockResolvedValue(
            job({
                status: "RECEIVED",
                stage: "PREPROCESSING",
                attempts: 2,
                errorReason: null,
            }),
        );

        const result = await service.retryJob("job-1", "PREPROCESSING");

        expect(repository.resetForRetry).toHaveBeenCalledWith(
            "job-1",
            "PREPROCESSING",
        );
        expect(result.attempts).toBe(2);
        expect(result.errorReason).toBeNull();
    });

    it("refuses to retry a job that is not failed", async () => {
        vi.mocked(repository.getJob).mockResolvedValue(
            job({ status: "RECEIVED" }),
        );

        await expect(
            service.retryJob("job-1", "PREPROCESSING"),
        ).rejects.toThrow(/failed/i);
        expect(repository.resetForRetry).not.toHaveBeenCalled();
    });
});

describe("service.getJobDetail", () => {
    it("returns the requested job", async () => {
        vi.mocked(repository.getJob).mockResolvedValue(job({ id: "job-7" }));

        const result = await service.getJobDetail("job-7");

        expect(repository.getJob).toHaveBeenCalledWith("job-7");
        expect(result.id).toBe("job-7");
    });
});
