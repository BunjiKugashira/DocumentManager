import { beforeEach, describe, expect, it, vi } from "vitest";

import * as intake from "./intake";

const mkdir = vi.fn();
const readdir = vi.fn();
const rename = vi.fn();
const stat = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("node:fs/promises", () => ({
    mkdir: (...args: unknown[]) => mkdir(...args),
    readdir: (...args: unknown[]) => readdir(...args),
    rename: (...args: unknown[]) => rename(...args),
    stat: (...args: unknown[]) => stat(...args),
}));

vi.mock("node:crypto", () => ({
    randomUUID: () => "uuid-1",
}));

vi.mock("../queue/ingestion", () => ({
    createIngestion: vi.fn(),
}));

import { createIngestion } from "../queue/ingestion";

beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.SCAN_INPUT_DIR;
    delete process.env.WORKSPACE_DIR;
    mkdir.mockResolvedValue(undefined);
    rename.mockResolvedValue(undefined);
    (createIngestion as ReturnType<typeof vi.fn>).mockResolvedValue({
        documentId: "doc-1",
        jobId: "job-1",
        pageId: "page-1",
        sessionId: "session-1",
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

describe("intake.claimFile", () => {
    it("moves the file from scan folder to workspace session dir", async () => {
        const originalRef = await intake.claimFile("doc.pdf");

        expect(mkdir).toHaveBeenCalledWith(
            "/data/uuid-1",
            expect.objectContaining({ recursive: true }),
        );
        expect(rename).toHaveBeenCalledWith(
            "/scan-inbox/doc.pdf",
            "/data/uuid-1/page-001.raw",
        );
        expect(originalRef).toBe("uuid-1/page-001.raw");
    });

    it("honours configured SCAN_INPUT_DIR and WORKSPACE_DIR", async () => {
        process.env.SCAN_INPUT_DIR = "/mnt/scan";
        process.env.WORKSPACE_DIR = "/mnt/workspace";

        await intake.claimFile("doc.pdf");

        expect(rename).toHaveBeenCalledWith(
            "/mnt/scan/doc.pdf",
            "/mnt/workspace/uuid-1/page-001.raw",
        );
    });

    it("propagates a rename failure", async () => {
        rename.mockRejectedValue(new Error("permission denied"));

        await expect(intake.claimFile("doc.pdf")).rejects.toThrow(
            "permission denied",
        );
    });
});

describe("intake.releaseFile", () => {
    it("moves the file back from workspace to scan folder", async () => {
        await intake.releaseFile("uuid-1/page-001.raw", "doc.pdf");

        expect(rename).toHaveBeenCalledWith(
            "/data/uuid-1/page-001.raw",
            "/scan-inbox/doc.pdf",
        );
    });
});

describe("intake.ingestFile", () => {
    it("claims the file and persists the ingestion with SCAN/HEADLESS", async () => {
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
    });

    it("releases the file back when the database write fails", async () => {
        (createIngestion as ReturnType<typeof vi.fn>).mockRejectedValue(
            new Error("db down"),
        );

        const result = await intake.ingestFile("doc.pdf");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("db down");

        // The file must have been moved back (Grundregel).
        expect(rename).toHaveBeenCalledTimes(2);
        expect(rename).toHaveBeenLastCalledWith(
            "/data/uuid-1/page-001.raw",
            "/scan-inbox/doc.pdf",
        );
    });

    it("reports a claim failure without attempting ingestion", async () => {
        rename.mockRejectedValue(new Error("scan folder gone"));

        const result = await intake.ingestFile("doc.pdf");

        expect(result.ok).toBe(false);
        expect(result.reason).toBe("scan folder gone");
        expect(createIngestion).not.toHaveBeenCalled();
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
