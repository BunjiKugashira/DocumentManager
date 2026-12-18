import { beforeEach, describe, expect, it, vi } from "vitest";

const runPipeline = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("./pipeline", () => ({
    runPipeline: (...args: unknown[]) => runPipeline(...args),
}));

import { processDocument } from "./agent";

beforeEach(() => {
    vi.clearAllMocks();
});

describe("agent.processDocument", () => {
    it("marks the job as processed and reports the output destination", async () => {
        runPipeline.mockResolvedValue({
            jobId: "job-1",
            ok: true,
            destination: "nas/session-1/doc-1/page-001.pdf",
        });

        const result = await processDocument("job-1");

        expect(result).toEqual({
            jobId: "job-1",
            ok: true,
            destination: "nas/session-1/doc-1/page-001.pdf",
        });
        expect(runPipeline).toHaveBeenCalledWith("job-1");
    });

    it("surfaces a pipeline failure without losing the job", async () => {
        runPipeline.mockResolvedValue({
            jobId: "job-2",
            ok: false,
            reason: "storage-unavailable",
        });

        const result = await processDocument("job-2");

        expect(result).toEqual({
            jobId: "job-2",
            ok: false,
            reason: "storage-unavailable",
        });
    });

    it("returns a failure result when the pipeline throws", async () => {
        runPipeline.mockRejectedValue(
            new Error("Job job-3 not found"),
        );

        const result = await processDocument("job-3");

        expect(result.ok).toBe(false);
        expect(result.jobId).toBe("job-3");
        expect(result.reason).toBeTruthy();
    });
});
