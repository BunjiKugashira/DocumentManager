import "server-only";

import { randomUUID } from "node:crypto";
import { copyFile, mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

import type { IngestionResult } from "../queue/ingestion";
import { createIngestion } from "../queue/ingestion";
import { runPipeline } from "../queue/pipeline";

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
 * Copies a scan folder file into the persistent workspace.
 *
 * The original scan file is deliberately left in place: it is the source of
 * truth and may only be removed once the document has been persisted to the
 * NAS (Grundregel). A copy is used instead of a move because the scan folder
 * and the workspace can live on different filesystems, where `rename` would
 * fail with EXDEV.
 *
 * @param fileName - The file name in the scan input directory.
 * @returns The workspace-relative originalRef of the copied file.
 * @throws If the file cannot be copied (missing, permission error, etc.).
 */
export async function copyToWorkspace(fileName: string): Promise<string> {
    const scanDir = resolveScanInputDir();
    const workspaceDir = resolveWorkspaceDir();
    const sessionId = randomUUID();
    const sessionDir = path.join(workspaceDir, sessionId);
    const fileNameTarget = "page-001.raw";

    await mkdir(sessionDir, { recursive: true });

    const sourcePath = path.join(scanDir, fileName);
    const targetPath = path.join(sessionDir, fileNameTarget);

    await copyFile(sourcePath, targetPath);

    return path.posix.join(sessionId, fileNameTarget);
}

/**
 * Removes a workspace copy, leaving the scan folder untouched.
 *
 * Used to clean up the temporary workspace copy after the document has been
 * persisted (or when a failure leaves it behind). The scan source file is
 * managed separately and is only removed on successful persistence.
 *
 * @param originalRef - The workspace-relative path of the copy to remove.
 * @throws If the file cannot be removed.
 */
export async function discardWorkspaceCopy(originalRef: string): Promise<void> {
    const workspaceDir = resolveWorkspaceDir();

    const targetPath = path.join(workspaceDir, ...originalRef.split("/"));
    await unlink(targetPath);
}

/**
 * Removes the source file from the scan folder.
 *
 * Must only be called once the document has been successfully persisted to
 * the NAS, in accordance with the Grundregel.
 *
 * @param fileName - The file name in the scan input directory.
 * @throws If the file cannot be removed.
 */
export async function deleteScanSource(fileName: string): Promise<void> {
    const scanDir = resolveScanInputDir();

    await unlink(path.join(scanDir, fileName));
}

/**
 * Ingests a single file from the scan folder, drives it to the NAS and
 * then clears the source.
 *
 * The file is copied into the workspace, persisted to the database and
 * driven through the pipeline. The scan source file is removed ONLY once the
 * pipeline reports the document was persisted to the NAS. On any failure the
 * scan source file is left untouched so the next intake pass can retry it,
 * while the temporary workspace copy is always cleaned up (Grundregel).
 *
 * @param fileName - The file name in the scan input directory.
 * @returns The intake result for this file.
 */
export async function ingestFile(fileName: string): Promise<IntakeResult> {
    let originalRef: string;

    try {
        originalRef = await copyToWorkspace(fileName);
    } catch (error) {
        return {
            fileName,
            ok: false,
            reason: error instanceof Error ? error.message : String(error),
        };
    }

    let result: IngestionResult;
    try {
        result = await createIngestion(
            {
                originalRef,
                pageNumber: 1,
                source: "SCAN",
                sourcePageCount: 1,
                mode: "HEADLESS",
            },
            "PREPROCESSING",
        );
    } catch (error) {
        await discardWorkspaceCopy(originalRef).catch(() => undefined);

        return {
            fileName,
            ok: false,
            reason: error instanceof Error ? error.message : String(error),
        };
    }

    const pipelineResult = await runPipeline(result.jobId);

    if (pipelineResult.ok) {
        await discardWorkspaceCopy(originalRef).catch(() => undefined);
        await deleteScanSource(fileName).catch(() => undefined);
        return { fileName, ok: true, result };
    }

    await discardWorkspaceCopy(originalRef).catch(() => undefined);

    return {
        fileName,
        ok: false,
        reason: pipelineResult.reason ?? "Pipeline failed",
        result,
    };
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
