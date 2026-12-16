import { beforeEach, describe, expect, it, vi } from "vitest";

import * as workspace from "./workspace";

const mkdir = vi.fn();
const writeFile = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("node:fs/promises", () => ({
    mkdir: (...args: unknown[]) => mkdir(...args),
    writeFile: (...args: unknown[]) => writeFile(...args),
}));

vi.mock("node:crypto", () => ({
    randomUUID: () => "session-uuid-1",
}));

beforeEach(() => {
    vi.clearAllMocks();
    mkdir.mockResolvedValue(undefined);
    writeFile.mockResolvedValue(undefined);
    delete process.env.WORKSPACE_DIR;
});

describe("workspace.createTestWorkspaceEntry", () => {
    it("creates a session directory under the default workspace", async () => {
        await workspace.createTestWorkspaceEntry("Invoice");

        expect(mkdir).toHaveBeenCalledWith(
            "/data/session-uuid-1",
            expect.objectContaining({ recursive: true }),
        );
    });

    it("honours a configured WORKSPACE_DIR", async () => {
        process.env.WORKSPACE_DIR = "/mnt/workspace";

        await workspace.createTestWorkspaceEntry("Invoice");

        expect(mkdir).toHaveBeenCalledWith(
            "/mnt/workspace/session-uuid-1",
            expect.objectContaining({ recursive: true }),
        );
    });

    it("writes a placeholder raw file describing the document", async () => {
        await workspace.createTestWorkspaceEntry("Invoice");

        expect(writeFile).toHaveBeenCalledTimes(1);
        const [filePath, payload, encoding] = writeFile.mock.calls[0];
        expect(filePath).toBe("/data/session-uuid-1/page-001.raw");
        expect(String(payload)).toContain("Invoice");
        expect(encoding).toBe("utf8");
    });

    it("returns a workspace-relative raw reference and a single page", async () => {
        const entry = await workspace.createTestWorkspaceEntry("Invoice");

        expect(entry.originalRef).toBe("session-uuid-1/page-001.raw");
        expect(entry.originalRef.startsWith("/")).toBe(false);
        expect(entry.sourcePageCount).toBe(1);
    });

    it("propagates a directory creation failure", async () => {
        mkdir.mockRejectedValue(new Error("no volume"));

        await expect(
            workspace.createTestWorkspaceEntry("Invoice"),
        ).rejects.toThrow("no volume");
        expect(writeFile).not.toHaveBeenCalled();
    });

    it("propagates a file write failure", async () => {
        writeFile.mockRejectedValue(new Error("disk full"));

        await expect(
            workspace.createTestWorkspaceEntry("Invoice"),
        ).rejects.toThrow("disk full");
    });
});
