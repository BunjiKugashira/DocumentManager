import { beforeEach, describe, expect, it, vi } from "vitest";

const { $disconnect, $transaction, PrismaClient, tx } = vi.hoisted(() => {
    const $disconnect = vi.fn().mockResolvedValue(undefined);
    const tx = {
        session: { create: vi.fn() },
        document: { create: vi.fn() },
        page: { create: vi.fn() },
        job: { create: vi.fn() },
    };
    const $transaction = vi.fn().mockImplementation(
        async (callback: (t: typeof tx) => Promise<unknown>) => callback(tx),
    );
    const clientInstance = { $transaction, $disconnect };
    class PrismaClient {
        constructor() {
            return clientInstance;
        }
    }
    return { $disconnect, $transaction, PrismaClient, tx };
});

vi.mock("@prisma/adapter-pg", () => ({ PrismaPg: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../../generated/prisma/client", () => ({ PrismaClient }));

import { createIngestion } from "./ingestion";

function seedTx() {
    tx.session.create.mockResolvedValue({ id: "session-1" });
    tx.document.create.mockResolvedValue({ id: "document-1" });
    tx.page.create.mockResolvedValue({ id: "page-1" });
    tx.job.create.mockResolvedValue({ id: "job-1" });
}

describe("createIngestion", () => {
    beforeEach(() => {
        process.env.DATABASE_URL = "postgresql://user:pass@localhost/db";
        vi.clearAllMocks();
        seedTx();
    });

    it("creates session, document, page and job in one transaction", async () => {
        const result = await createIngestion({
            originalRef: "data/sess/test.png",
            source: "UPLOAD",
            mode: "BROWSER",
        });

        expect($transaction).toHaveBeenCalledTimes(1);
        expect(tx.session.create).toHaveBeenCalledTimes(1);
        expect(tx.document.create).toHaveBeenCalledTimes(1);
        expect(tx.page.create).toHaveBeenCalledTimes(1);
        expect(tx.job.create).toHaveBeenCalledTimes(1);
        expect(result).toEqual({
            sessionId: "session-1",
            documentId: "document-1",
            pageId: "page-1",
            jobId: "job-1",
        });
    });

    it("uses the given source and mode on the session", async () => {
        await createIngestion({
            originalRef: "data/sess/test.png",
            source: "SCAN",
            mode: "HEADLESS",
        });

        const [sessionData] = tx.session.create.mock.calls[0];
        expect(sessionData.data.source).toBe("SCAN");
        expect(sessionData.data.mode).toBe("HEADLESS");
    });

    it("links page and document to the new session and persists raw metadata", async () => {
        await createIngestion({
            originalRef: "data/sess/page-3.png",
            title: "Invoice 2024",
            pageNumber: 3,
            sourcePageCount: 5,
            source: "UPLOAD",
            mode: "BROWSER",
        });

        const [documentArgs] = tx.document.create.mock.calls[0];
        const [pageArgs] = tx.page.create.mock.calls[0];

        expect(documentArgs.data.sessionId).toBe("session-1");
        expect(documentArgs.data.title).toBe("Invoice 2024");

        expect(pageArgs.data.sessionId).toBe("session-1");
        expect(pageArgs.data.originalRef).toBe("data/sess/page-3.png");
        expect(pageArgs.data.pageNumber).toBe(3);
        expect(pageArgs.data.documentId).toBe("document-1");
    });

    it("creates the job in RECEIVED status at the requested stage", async () => {
        await createIngestion(
            {
                originalRef: "data/sess/test.png",
                source: "SCAN",
                mode: "HEADLESS",
            },
            "READING",
        );

        const [jobArgs] = tx.job.create.mock.calls[0];
        expect(jobArgs.data.sessionId).toBe("session-1");
        expect(jobArgs.data.documentId).toBe("document-1");
        expect(jobArgs.data.stage).toBe("READING");
        expect(jobArgs.data.status).toBe("RECEIVED");
    });

    it("defaults to the PREPROCESSING stage when none is given", async () => {
        await createIngestion({
            originalRef: "data/sess/test.png",
            source: "UPLOAD",
            mode: "BROWSER",
        });

        const [jobArgs] = tx.job.create.mock.calls[0];
        expect(jobArgs.data.stage).toBe("PREPROCESSING");
    });

    it("rolls back and propagates the error when a write fails", async () => {
        tx.page.create.mockRejectedValue(new Error("disk full"));

        await expect(
            createIngestion({
                originalRef: "data/sess/test.png",
                source: "UPLOAD",
                mode: "BROWSER",
            }),
        ).rejects.toThrow("disk full");
    });

    it("always disconnects the client", async () => {
        await createIngestion({
            originalRef: "data/sess/test.png",
            source: "UPLOAD",
            mode: "BROWSER",
        });

        expect($disconnect).toHaveBeenCalledTimes(1);
    });
});
