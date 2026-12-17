import { z } from "zod";

/** The successful result returned by the `createTestDocument` action. */
export const scanResultSchema = z
  .object({
    jobId: z.string().min(1),
    sessionId: z.string().min(1),
    status: z.literal("ok"),
  })
  .strict();

/** The failure result returned by the `createTestDocument` action. */
export const scanErrorSchema = z
  .object({
    status: z.literal("error"),
  })
  .strict();

/** Union of every shape the `createTestDocument` action may return. */
export const scanResponseSchema = z.union([scanResultSchema, scanErrorSchema]);

/** A snapshot of the persistent scan-folder watcher. */
export const watcherStateSchema = z
  .object({
    lastIngestAt: z.string().nullable(),
    lastIngestOk: z.boolean().nullable(),
    lastIngestReason: z.string().nullable(),
    processedCount: z.number().int().nonnegative(),
    running: z.boolean(),
  })
  .strict();

/** The successful result of the `getScanFolderStatus` action. */
export const scanFolderStatusSchema = z
  .object({
    pendingCount: z.number().int().nonnegative(),
    status: z.literal("ok"),
    watcher: watcherStateSchema,
  })
  .strict();

/** The failure result of the `getScanFolderStatus` action. */
export const scanFolderStatusErrorSchema = z
  .object({
    pendingCount: z.number().int().nonnegative(),
    status: z.literal("error"),
    watcher: watcherStateSchema,
  })
  .strict();

/** Union of every shape `getScanFolderStatus` may return. */
export const scanFolderStatusResponseSchema = z.union([
  scanFolderStatusSchema,
  scanFolderStatusErrorSchema,
]);

/** The successful result of the `ingestNow` action. */
export const ingestNowResultSchema = z
  .object({
    ok: z.boolean(),
    reason: z.string().nullable(),
    status: z.literal("ok"),
  })
  .strict();

/** The failure result of the `ingestNow` action. */
export const ingestNowErrorSchema = z
  .object({
    ok: z.boolean(),
    reason: z.string().nullable(),
    status: z.literal("error"),
  })
  .strict();

/** Union of every shape `ingestNow` may return. */
export const ingestNowResponseSchema = z.union([
  ingestNowResultSchema,
  ingestNowErrorSchema,
]);
