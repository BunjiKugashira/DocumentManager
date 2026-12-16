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
