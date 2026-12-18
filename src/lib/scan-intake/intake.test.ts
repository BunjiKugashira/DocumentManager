import { beforeEach, describe, expect, it, vi } from "vitest";

import * as intake from "./intake";

const copyFile = vi.fn();
const mkdir = vi.fn();
const readdir = vi.fn();
const stat = vi.fn();
const unlink = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("node:fs/promises", () => ({
    copyFile: (...args: unknown[]) => copyFile(...args),
    mkdir: (...args: unknown[]) => mkdir(...args),
    readdir: (...args: unknown[]) => readdir(...args),
    stat: (...args: unknown[]) => stat(...args),
    unlink: (...args: unknown[]) => unlink(...args),
}));

vi.mock("node:crypto", () => ({
    randomUUID: () => "uuid-1",
}));

vi.mock("../queue/ingestion", () => ({
    createIngestion: vi.fn(),
}));

vi.mock("../queue/pipeline", () => ({
    runPipeline: vi.fn(),
}));

import { createIngestion } from "../queue/ingestion";
import { runPipeline } from "../queue/pipeline";

beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.SCAN_INPUT_DIR;
    delete process.env.WORKSPACE_DIR;
    copyFile.mockResolvedValue(undefined);
    mkdir.mockResolvedValue(undefined);
    unlink.mockResolvedValue(undefined);
    (createIngestion as ReturnType<typeof vi.fn>).mockResolvedValue({
        documentId: "doc-1",
        jobId: "job-1",
        pageId: "page-1",
        sessionId: "session-1",
    });
    (runPipeline as ReturnType<typeof vi.fn>).mockResolvedValue({
        destination: "nas/session-1/doc-1/page-001.pdf",
        jobId: "job-1",
        ok: true,
    });
});

describe("intake.listPendingFiles", () => {
    it("returns regular files, skipping dotfiles and directories", async () => {
        readdir.mockResolvedValue([".hidden", "dir", "a.pdf", "b.pdf"]);

        stat.mockImplementation(async (filePath: string) => {
            if (filePath.includes("dir")) {
                return { isFile: () => false };
            }
            if (filePath.includes(".hidden")) {
                return { isFile: () => false };
            }
            return { isFile: () => true };
        });

        const files = await intake.listPendingFiles();
        expect(files).toEqual(["a.pdf", "b.pdf"]);
    });

    it("returns an empty array when the scan folder is missing", async () => {
        readdir.mockRejectedValue(new Error("ENOENT"));

        const files = await intake.listPendingFiles();
        expect(files).toEqual([]);
    });

    it("honours a configured SCAN_INPUT_DIR", async () => {
        process.env.SCAN_INPUT_DIR = "/mnt/scan";
        readdir.mockResolvedValue(["a.pdf"]);
        stat.mockResolvedValue({ isFile: () => true });

        await intake.listPendingFiles();
        expect(readdir).toHaveBeenCalledWith("/mnt/scan");
    });
});

describe("intake.copyToWorkspace", () => {
    it("copies the file from scan folder to workspace session dir", async () => {
        const originalRef = await intake.copyToWorkspace("doc.pdf");

        expect(mkdir).toHaveBeenCalledWith(
            "/data/uuid-1",
            expect.objectContaining({ recursive: true }),
        );
        expect(copyFile).toHaveBeenCalledWith(
            "/scan-inbox/doc.pdf",
            "/data/uuid-1/page-001.raw",
        );
        expect(originalRef).toBe("uuid-1/page-001.raw");
    });

    it("honours configured SCAN_INPUT_DIR and WORKSPACE_DIR", async () => {
        process.env.SCAN_INPUT_DIR = "/mnt/scan";
        process.env.WORKSPACE_DIR = "/mnt/workspace";

        await intake.copyToWorkspace("doc.pdf");

        expect(copyFile).toHaveBeenCalledWith(
            "/mnt/scan/doc.pdf",
            "/mnt/workspace/uuid-1/page-001.raw",
        );
    });

    it("propagates a copy failure", async () => {
        copyFile.mockRejectedValue(new Error("permission denied"));

        await expect(intake.copyToWorkspace("doc.pdf")).rejects.toThrow(
            "permission denied",
        );
    });
});

describe("intake.discardWorkspaceCopy", () => {
    it("removes the workspace copy without touching the scan folder", async () => {
        await intake.discardWorkspaceCopy("uuid-1/page-001.raw");

        expect(unlink).toHaveBeenCalledWith("/data/uuid-1/page-001.raw");
    });
});

describe("intake.deleteScanSource", () => {
    it("removes the source file from the scan folder", async () => {
        await intake.deleteScanSource("doc.pdf");

        expect(unlink).toHaveBeenCalledWith("/scan-inbox/doc.pdf");
    });
});

describe("intake.ingestFile", () => {
    it("copies, ingests, drives the pipeline, then removes both copies", async () => {
        const result = await intake.ingestFile("doc.pdf");

        expect(result.ok).toBe(true);
        expect(result.fileName).toBe("doc.pdf");
        expect(result.result?.sessionId).toBe("session-1");

        expect(createIngestion).toHaveBeenCalledWith(
            {
                originalRef: "uuid-1/page-001.raw",
                pageNumber: 1,
                source: "SCAN",
                sourcePageCount: 1,
                mode: "HEADLESS",
            },
            "PREPROCESSING",
        );

        // The pipeline drives the job to the NAS.
        expect(runPipeline).toHaveBeenCalledWith("job-1");

        // Only after successful persistence are BOTH copies removed:
        // the workspace copy and the scan source file.
        expect(unlink).toHaveBeenCalledTimes(2);
        expect(unlink).toHaveBeenCalledWith("/data/uuid-1/page-001.raw");
        expect(unlink).toHaveBeenCalledWith("/scan-inbox/doc.pdf");
    });

    it("keeps the scan source when the database write fails", async () => {
        (createIngestion as ReturnType<typeof vi.fn>).mockRejectedValue(
            new Error("db down"),
        );

        const result = await intake.ingestFile("doc.pdf");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("db down");
        expect(runPipeline).not.toHaveBeenCalled();

        // The workspace copy is discarded, but the scan source must remain
        // untouched in the scan folder (Grundregel).
        expect(unlink).toHaveBeenCalledTimes(1);
        expect(unlink).toHaveBeenCalledWith("/data/uuid-1/page-001.raw");
    });

    it("keeps the scan source when the pipeline fails", async () => {
        (runPipeline as ReturnType<typeof vi.fn>).mockResolvedValue({
            jobId: "job-1",
            ok: false,
            reason: "NAS unreachable",
        });

        const result = await intake.ingestFile("doc.pdf");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("NAS unreachable");

        // The document was NOT persisted to the NAS, so the scan source
        // must remain in the scan folder; only the workspace copy is removed.
        expect(createIngestion).toHaveBeenCalledTimes(1);
        expect(unlink).toHaveBeenCalledTimes(1);
        expect(unlink).toHaveBeenCalledWith("/data/uuid-1/page-001.raw");
    });

    it("reports a copy failure without attempting ingestion", async () => {
        copyFile.mockRejectedValue(new Error("scan folder gone"));

        const result = await intake.ingestFile("doc.pdf");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("scan folder gone");
        expect(createIngestion).not.toHaveBeenCalled();
        expect(unlink).not.toHaveBeenCalled();
    });
});

describe("intake.ingestAll", () => {
    it("ingests all pending files in order", async () => {
        readdir.mockResolvedValue(["a.pdf", "b.pdf"]);
        stat.mockResolvedValue({ isFile: () => true });

        const results = await intake.ingestAll();

        expect(results).toHaveLength(2);
        expect(results[0].fileName).toBe("a.pdf");
        expect(results[1].fileName).toBe("b.pdf");
        expect(createIngestion).toHaveBeenCalledTimes(2);
    });

    it("returns an empty array when no files are pending", async () => {
        readdir.mockResolvedValue([]);

        const results = await intake.ingestAll();
        expect(results).toEqual([]);
        expect(createIngestion).not.toHaveBeenCalled();
    });
});
