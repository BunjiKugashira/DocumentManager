import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** Default directory for persistent raw files inside the app container. */
const DEFAULT_WORKSPACE_DIR = "/data";

/**
 * A raw file entry created in the persistent workspace.
 *
 * @property originalRef - Workspace-relative path of the raw file.
 * @property sourcePageCount - The number of pages the raw entry represents.
 */
export interface TestWorkspaceEntry {
    originalRef: string;
    sourcePageCount: number;
}

/**
 * Resolves the workspace directory from the environment.
 *
 * @returns The absolute workspace directory path.
 */
function resolveWorkspaceDir(): string {
    const configured = process.env.WORKSPACE_DIR?.trim();
    return configured && configured.length > 0 ? configured : DEFAULT_WORKSPACE_DIR;
}

/**
 * Creates a raw file for a synthetic test document in the persistent
 * workspace and returns a workspace-relative reference to it.
 *
 * The raw entry lives in a persistent volume, not the database, so the
 * ingestion pipeline has a concrete input to read while remaining cheap to
 * create. The function is atomic in the sense that it does not report a
 * successful entry unless both the directory and the file exist on disk.
 *
 * @param title - The human-readable title of the test document.
 * @returns The created workspace entry (relative ref + page count).
 * @throws If the directory or file cannot be created on disk.
 */
export async function createTestWorkspaceEntry(
    title: string,
): Promise<TestWorkspaceEntry> {
    const workspaceDir = resolveWorkspaceDir();
    const sessionId = randomUUID();
    const sessionDir = path.join(workspaceDir, sessionId);

    await mkdir(sessionDir, { recursive: true });

    const fileName = "page-001.raw";
    const filePath = path.join(sessionDir, fileName);
    const payload = [
        "DocumentManager test ingest",
        `Title: ${title}`,
        `Created: ${new Date().toISOString()}`,
        "",
        "This placeholder stands in for a scanned page so the queue can be",
        "exercised end-to-end without a physical scanner.",
    ].join("\n");

    await writeFile(filePath, payload, "utf8");

    const originalRef = path.posix.join(sessionId, fileName);
    return { originalRef, sourcePageCount: 1 };
}
