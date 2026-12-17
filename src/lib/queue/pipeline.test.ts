import { beforeEach, describe, expect, it, vi } from "vitest";

const getJob = vi.fn();
const transitionJob = vi.fn();
const storeDocument = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("./repository", () => ({
    getJob: (...args: unknown[]) => getJob(...args),
}));

vi.mock("./service", () => ({
    transitionJob: (...args: unknown[]) => transitionJob(...args),
}));

vi.mock("../storage/adapter", () => ({
    storeDocument: (...args: unknown[]) => storeDocument(...args),
}));

import * as pipeline from "./pipeline";

beforeEach(() => {
    vi.clearAllMocks();
    pipeline.setOriginalRefResolver(async () => "session-1/page-001.raw");
    transitionJob.mockResolvedValue({});
    storeDocument.mockResolvedValue({ destination: "/nas/doc.pdf", status: "ok" });
});

function mockJob(overrides: Record<string, unknown> = {}) {
    const job = {
        attempts: 0,
        documentId: "doc-1",
        errorReason: null,
        id: "job-1",
        sessionId: "session-1",
        stage: "PREPROCESSING",
        status: "RECEIVED",
        ...overrides,
    };
    getJob.mockResolvedValue(job);
    return job;
}

describe("pipeline.runPipeline", () => {
    it("walks a RECEIVED job through all states to STORING and COMPLETED", async () => {
        mockJob({ status: "RECEIVED" });

        const result = await pipeline.runPipeline("job-1");

        expect(result.ok).toBe(true);
        expect(result.destination).toBe("/nas/doc.pdf");

        // Each transition must have been attempted in order.
        const transitions = transitionJob.mock.calls.map(
            (call: unknown[]) => call[1],
        );
        expect(transitions).toEqual([
            "PREPROCESSING",
            "WAITING_FOR_READING",
            "READING",
            "WAITING_FOR_CLASSIFICATION",
            "CLASSIFYING",
            "READY_FOR_STORAGE",
            "STORING",
            "COMPLETED",
        ]);
    });

    it("skips states the job has already passed", async () => {
        mockJob({ status: "READY_FOR_STORAGE" });

        const result = await pipeline.runPipeline("job-1");

        expect(result.ok).toBe(true);

        const transitions = transitionJob.mock.calls.map(
            (call: unknown[]) => call[1],
        );
        expect(transitions).toEqual(["STORING", "COMPLETED"]);
    });

    it("marks the job FAILED with the reason when storage fails", async () => {
        mockJob({ status: "RECEIVED" });
        storeDocument.mockResolvedValue({
            reason: "NAS unreachable",
            status: "temporary_failure",
        });

        const result = await pipeline.runPipeline("job-1");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("NAS unreachable");

        const lastCall = transitionJob.mock.calls.at(-1);
        expect(lastCall).toEqual(["job-1", "FAILED", "NAS unreachable"]);
    });

    it("reports not_configured when STORAGE_ROOT is missing", async () => {
        mockJob({ status: "RECEIVED" });
        storeDocument.mockResolvedValue({ status: "not_configured" });

        const result = await pipeline.runPipeline("job-1");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("Storage root is not configured");
    });

    it("rejects a job that is already terminal", async () => {
        mockJob({ status: "COMPLETED" });

        await expect(pipeline.runPipeline("job-1")).rejects.toThrow(
            "terminal state",
        );
    });

    it("fails the job when no document is linked", async () => {
        mockJob({ documentId: null, status: "RECEIVED" });

        const result = await pipeline.runPipeline("job-1");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("Job has no associated document");
    });

    it("fails the job when the original reference cannot be resolved", async () => {
        mockJob({ status: "RECEIVED" });
        pipeline.setOriginalRefResolver(
            async () => {
                throw new Error("no page found");
            },
        );

        await expect(pipeline.runPipeline("job-1")).rejects.toThrow(
            "no page found",
        );
    });
});
