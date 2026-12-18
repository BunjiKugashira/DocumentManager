import { beforeEach, describe, expect, it, vi } from "vitest";

const processDocument = vi.fn();
const createIngestion = vi.fn();
const createTestWorkspaceEntry = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@/lib/queue/agent", () => ({
    processDocument: (...args: unknown[]) => processDocument(...args),
}));

vi.mock("@/lib/queue/ingestion", () => ({
    createIngestion: (...args: unknown[]) => createIngestion(...args),
}));

vi.mock("@/lib/queue/workspace", () => ({
    createTestWorkspaceEntry: (...args: unknown[]) =>
        createTestWorkspaceEntry(...args),
}));

vi.mock("@/lib/scan-intake/watcher", () => ({
    getPendingCount: vi.fn(),
    getWatcherState: vi.fn(),
    triggerIntake: vi.fn(),
}));

import { createTestDocument } from "./scan-action";

beforeEach(() => {
    vi.clearAllMocks();
    createTestWorkspaceEntry.mockResolvedValue({
        originalRef: "session-1/page-001.raw",
        sourcePageCount: 1,
    });
    createIngestion.mockResolvedValue({
        documentId: "doc-1",
        jobId: "job-1",
        pageId: "page-1",
        sessionId: "session-1",
    });
});

describe("createTestDocument", () => {
    it("drives the job through the agent and reports success", async () => {
        processDocument.mockResolvedValue({
            jobId: "job-1",
            ok: true,
            destination: "nas/session-1/doc-1/page-001.pdf",
        });

        const result = await createTestDocument("Titel");

        expect(processDocument).toHaveBeenCalledWith("job-1");
        expect(result).toEqual({
            status: "ok",
            jobId: "job-1",
            sessionId: "session-1",
        });
    });

    it("reports an error when the agent does not process the job", async () => {
        processDocument.mockResolvedValue({
            jobId: "job-1",
            ok: false,
            reason: "storage-unavailable",
        });

        const result = await createTestDocument("Titel");

        expect(processDocument).toHaveBeenCalledWith("job-1");
        expect(result).toEqual({ status: "error" });
    });

    it("reports an error when ingestion persistence fails", async () => {
        createIngestion.mockRejectedValue(new Error("db down"));

        const result = await createTestDocument("Titel");

        expect(processDocument).not.toHaveBeenCalled();
        expect(result).toEqual({ status: "error" });
    });
});
