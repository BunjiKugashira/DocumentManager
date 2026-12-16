import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
    checkStorageAvailability,
    isSafeWorkspaceRef,
    storeDocument,
} from "./adapter";

const tempRoots: string[] = [];

async function createTempDir(prefix: string): Promise<string> {
    const dir = await mkdtemp(join(tmpdir(), prefix));
    tempRoots.push(dir);
    return dir;
}

afterAll(async () => {
    await Promise.all(
        tempRoots.map((dir) => rm(dir, { recursive: true, force: true })),
    );
});

describe("isSafeWorkspaceRef", () => {
    it("accepts plain relative paths", () => {
        expect(isSafeWorkspaceRef("documents/invoice.pdf")).toBe(true);
    });

    it("rejects absolute paths", () => {
        expect(isSafeWorkspaceRef("/etc/passwd")).toBe(false);
        expect(isSafeWorkspaceRef("C:\\temp\\evil.pdf")).toBe(false);
    });

    it("rejects parent traversal", () => {
        expect(isSafeWorkspaceRef("../secret.pdf")).toBe(false);
        expect(isSafeWorkspaceRef("a/../../secret.pdf")).toBe(false);
    });

    it("rejects empty or null-byte paths", () => {
        expect(isSafeWorkspaceRef("")).toBe(false);
        expect(isSafeWorkspaceRef("doc\u0000.pdf")).toBe(false);
    });
});

describe("checkStorageAvailability", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        delete process.env.STORAGE_ROOT;
    });

    it("reports not_configured when STORAGE_ROOT is missing", async () => {
        const result = await checkStorageAvailability();
        expect(result).toEqual({ status: "not_configured" });
    });

    it("reports temporary_failure when the mount is missing", async () => {
        const missing = join(await createTempDir("nas-missing-"), "absent");
        process.env.STORAGE_ROOT = missing;
        const result = await checkStorageAvailability();
        expect(result.status).toBe("temporary_failure");
    });

    it("reports ok when the mount exists", async () => {
        const root = await createTempDir("nas-ok-");
        process.env.STORAGE_ROOT = root;
        const result = await checkStorageAvailability();
        expect(result).toEqual({ status: "ok", destination: root });
    });

    it("reports temporary_failure when the path is a file, not a directory", async () => {
        const dir = await createTempDir("nas-file-");
        const file = join(dir, "not-a-dir");
        await writeFile(file, "x");
        process.env.STORAGE_ROOT = file;
        const result = await checkStorageAvailability();
        expect(result.status).toBe("temporary_failure");
    });
});

describe("storeDocument", () => {
    let workspaceDir: string;
    let sourcePath: string;

    beforeEach(async () => {
        workspaceDir = await createTempDir("workspace-");
        sourcePath = join(workspaceDir, "original.pdf");
        await writeFile(sourcePath, "scan bytes");
    });

    it("rejects unsafe destination refs without touching disk", async () => {
        process.env.STORAGE_ROOT = await createTempDir("nas-unsafe-");
        await expect(
            storeDocument(sourcePath, "../outside.pdf"),
        ).rejects.toThrow("unsafe destination path");
    });

    it("writes the file atomically into the archive root", async () => {
        const root = await createTempDir("nas-store-");
        process.env.STORAGE_ROOT = root;

        const result = await storeDocument(
            sourcePath,
            "documents/inbox-2026/letter.pdf",
        );

        expect(result).toEqual({
            status: "ok",
            destination: join(root, "documents/inbox-2026/letter.pdf"),
        });
        const written = await readFile(
            join(root, "documents/inbox-2026/letter.pdf"),
            "utf8",
        );
        expect(written).toBe("scan bytes");
    });

    it("never overwrites an existing destination (collision)", async () => {
        const root = await createTempDir("nas-collision-");
        process.env.STORAGE_ROOT = root;
        await mkdir(join(root, "documents"), { recursive: true });
        await writeFile(join(root, "documents/existing.pdf"), "previous");

        const result = await storeDocument(sourcePath, "documents/existing.pdf");

        expect(result.status).toBe("temporary_failure");
        const preserved = await readFile(
            join(root, "documents/existing.pdf"),
            "utf8",
        );
        expect(preserved).toBe("previous");
    });

    it("reports temporary_failure when the source file is missing", async () => {
        const root = await createTempDir("nas-missing-src-");
        process.env.STORAGE_ROOT = root;
        const result = await storeDocument(
            join(workspaceDir, "absent.pdf"),
            "documents/absent.pdf",
        );
        expect(result.status).toBe("temporary_failure");
    });

    it("reports not_configured when STORAGE_ROOT is unset", async () => {
        delete process.env.STORAGE_ROOT;
        const result = await storeDocument(sourcePath, "documents/x.pdf");
        expect(result).toEqual({ status: "not_configured" });
    });
});
