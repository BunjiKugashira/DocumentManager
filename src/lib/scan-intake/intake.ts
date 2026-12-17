import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readdir, rename, stat } from "node:fs/promises";
import path from "node:path";

import type { IngestionResult } from "../queue/ingestion";
import { createIngestion } from "../queue/ingestion";

/** Default scan input directory inside the app container. */
const DEFAULT_SCAN_INPUT_DIR = "/scan-inbox";

/** Default workspace directory for raw files. */
const DEFAULT_WORKSPACE_DIR = "/data";

/** Result of processing a single scan folder file. */
export interface IntakeResult {
    fileName: string;
    ok: boolean;
    reason?: string;
    result?: IngestionResult;
}

/**
 * Resolves the scan input directory from the environment.
 *
 * @returns The absolute scan input directory path.
 */
function resolveScanInputDir(): string {
    const configured = process.env.SCAN_INPUT_DIR?.trim();
    return configured && configured.length > 0 ? configured : DEFAULT_SCAN_INPUT_DIR;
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
 * Lists pending files in the scan input folder.
 *
 * Only regular files are returned; subdirectories and dotfiles are skipped.
 *
 * @returns An array of file names (not full paths).
 */
export async function listPendingFiles(): Promise<string[]> {
    const dir = resolveScanInputDir();

    let entries: string[];
    try {
        entries = await readdir(dir);
    } catch {
        return [];
    }

    const files: string[] = [];
    for (const entry of entries) {
        if (entry.startsWith(".")) {
            continue;
        }
        try {
            const info = await stat(path.join(dir, entry));
            if (info.isFile()) {
                files.push(entry);
            }
        } catch {
            // File may have been removed concurrently; skip.
        }
    }
    return files.sort();
}

/**
 * Claims a file by atomically moving it out of the scan folder into the
 * persistent workspace. This move is the deduplication and exactly-once
 * mechanism: if the move fails, the file remains in the scan folder.
 *
 * @param fileName - The file name in the scan input directory.
 * @returns The workspace-relative originalRef of the claimed file.
 * @throws If the file cannot be claimed (missing, permission error, etc.).
 */
export async function claimFile(fileName: string): Promise<string> {
    const scanDir = resolveScanInputDir();
    const workspaceDir = resolveWorkspaceDir();
    const sessionId = randomUUID();
    const sessionDir = path.join(workspaceDir, sessionId);
    const fileNameTarget = "page-001.raw";

    await mkdir(sessionDir, { recursive: true });

    const sourcePath = path.join(scanDir, fileName);
    const targetPath = path.join(sessionDir, fileNameTarget);

    await rename(sourcePath, targetPath);

    return path.posix.join(sessionId, fileNameTarget);
}

/**
 * Releases a previously claimed file back into the scan folder, undoing the
 * claim. This implements the Grundregel: if the document could not be
 * persisted, the source folder must be restored.
 *
 * @param originalRef - The workspace-relative path of the claimed file.
 * @param fileName - The original file name to restore.
 * @throws If the file cannot be moved back.
 */
export async function releaseFile(
    originalRef: string,
    fileName: string,
): Promise<void> {
    const workspaceDir = resolveWorkspaceDir();
    const scanDir = resolveScanInputDir();

    const sourcePath = path.join(workspaceDir, ...originalRef.split("/"));
    const targetPath = path.join(scanDir, fileName);

    await rename(sourcePath, targetPath);
}

/**
 * Ingests a single file from the scan folder into the database.
 *
 * The file is atomically claimed (moved to the workspace), then the
 * ingestion is persisted. If the database write fails, the file is moved
 * back to the scan folder (Grundregel).
 *
 * @param fileName - The file name in the scan input directory.
 * @returns The intake result for this file.
 */
export async function ingestFile(fileName: string): Promise<IntakeResult> {
    let originalRef: string;

    try {
        originalRef = await claimFile(fileName);
    } catch (error) {
        return {
            fileName,
            ok: false,
            reason: error instanceof Error ? error.message : String(error),
        };
    }

    try {
        const result = await createIngestion(
            {
                originalRef,
                pageNumber: 1,
                source: "SCAN",
                sourcePageCount: 1,
                mode: "HEADLESS",
            },
            "PREPROCESSING",
        );

        return { fileName, ok: true, result };
    } catch (error) {
        await releaseFile(originalRef, fileName).catch(() => undefined);

        return {
            fileName,
            ok: false,
            reason: error instanceof Error ? error.message : String(error),
        };
    }
}

/**
 * Ingests all pending files from the scan folder.
 *
 * Files are processed sequentially to maintain order and avoid concurrent
 * claims of the same file.
 *
 * @returns An array of per-file intake results.
 */
export async function ingestAll(): Promise<IntakeResult[]> {
    const files = await listPendingFiles();
    const results: IntakeResult[] = [];

    for (const file of files) {
        const result = await ingestFile(file);
        results.push(result);
    }

    return results;
}
