import "server-only";

import { createReadStream, createWriteStream } from "node:fs";
import { promises as fsPromises } from "node:fs";
import { isAbsolute, join, normalize, relative } from "node:path";
import { pipeline } from "node:stream/promises";

import { getStorageConfig } from "./config";

/**
 * Outcome kinds of a storage attempt, as required by the spec.
 *
 * - `ok` — the document is fully persisted at the given destination.
 * - `temporary_failure` — the operation could not complete (NAS unreachable,
 *   collision, I/O error). The caller must keep the input source unchanged.
 * - `not_configured` — no `STORAGE_ROOT` is configured; no local
 *   substitute is created.
 */
export type StorageResult =
    | { destination: string; status: "ok" }
    | { reason: string; status: "temporary_failure" }
    | { status: "not_configured" };

/**
 * Validates a workspace-relative path against traversal attacks.
 *
 * @param sourceRef - The relative path to validate.
 * @returns `true` when the path is safe to resolve under the workspace.
 */
export function isSafeWorkspaceRef(sourceRef: string): boolean {
    if (typeof sourceRef !== "string" || sourceRef.length === 0) {
        return false;
    }

    if (sourceRef.includes("\0")) {
        return false;
    }

    if (isAbsolute(sourceRef) || sourceRef.includes("\\")) {
        return false;
    }

    if (/^[A-Za-z]:/.test(sourceRef)) {
        return false;
    }

    const normalized = normalize(sourceRef);

    if (normalized.startsWith("..") || normalized.startsWith("/")) {
        return false;
    }

    return !normalized.split("/").includes("..");
}

/**
 * Resolves the archive root, preferring the value persisted in the database
 * (configured via the settings UI) and falling back to `STORAGE_ROOT` from the
 * environment when no persisted value exists or the database is unreachable.
 *
 * @returns The resolved root path, or `undefined` when none is available.
 */
async function resolveStorageRoot(): Promise<string | undefined> {
    const fromEnv = process.env.STORAGE_ROOT?.trim();

    try {
        const config = await getStorageConfig();
        const fromDatabase = config?.rootPath?.trim();

        if (fromDatabase) {
            return fromDatabase;
        }
    } catch {
        // Database unavailable; fall back to the environment value.
    }

    return fromEnv ? fromEnv : undefined;
}

/**
 * Checks whether the NAS archive root is present and usable.
 *
 * @returns A strict result describing the availability.
 */
export async function checkStorageAvailability(): Promise<StorageResult> {
    const root = await resolveStorageRoot();

    if (!root) {
        return { status: "not_configured" };
    }

    try {
        const info = await fsPromises.stat(root);

        if (!info.isDirectory()) {
            return {
                reason: "Storage root is not a directory",
                status: "temporary_failure",
            };
        }

        return { destination: root, status: "ok" };
    } catch {
        return {
            reason: "Storage root is not reachable",
            status: "temporary_failure",
        };
    }
}

async function renameWithinSameDir(from: string, to: string): Promise<void> {
    const handle = await fsPromises.open(from, "r");

    try {
        await handle.sync();
    } finally {
        await handle.close();
    }

    await fsPromises.rename(from, to);
}

/**
 * Safely stores a source file into the mounted NAS archive root.
 *
 * @param sourcePath - Absolute path of the raw file in the workspace.
 * @param destinationRef - Archive-root-relative destination path.
 * @returns A strict three-state result.
 * @throws If `destinationRef` fails path validation.
 */
export async function storeDocument(
    sourcePath: string,
    destinationRef: string,
): Promise<StorageResult> {
    if (!isSafeWorkspaceRef(destinationRef)) {
        throw new Error("unsafe destination path");
    }

    const root = await resolveStorageRoot();

    if (!root) {
        return { status: "not_configured" };
    }

    const destination = join(root, normalize(destinationRef));
    const targetDir = relative(root, destination);
    const parentDir = targetDir.includes("/")
        ? join(root, targetDir.slice(0, targetDir.lastIndexOf("/")))
        : root;
    const tempPath = `${destination}.${Date.now()}.tmp`;

    try {
        await fsPromises.stat(destination);

        return {
            reason: "Destination already exists",
            status: "temporary_failure",
        };
    } catch {
        // Not present, safe to create.
    }

    try {
        await fsPromises.mkdir(parentDir, { recursive: true });

        await pipeline(
            createReadStream(sourcePath),
            createWriteStream(tempPath),
        );

        await renameWithinSameDir(tempPath, destination);

        return { destination, status: "ok" };
    } catch (error) {
        await fsPromises.unlink(tempPath).catch(() => undefined);

        return {
            reason: error instanceof Error ? error.message : String(error),
            status: "temporary_failure",
        };
    }
}
