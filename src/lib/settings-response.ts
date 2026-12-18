import { z } from "zod";

/** The shape returned by `saveNasSettings` and `removeNasSettings`. */
export const nasMutationResult = z.object({
  ok: z.boolean(),
  message: z.string(),
});

/** The shape returned by `getNasSettingsStatus`. */
export const nasStatusResult = z.object({
  configured: z.boolean(),
  host: z.string().nullable(),
  port: z.number().nullable(),
  share: z.string().nullable(),
  rootPath: z.string().nullable(),
  username: z.string().nullable(),
  message: z.string(),
});

export type NasMutationResult = z.infer<typeof nasMutationResult>;
export type NasStatusResult = z.infer<typeof nasStatusResult>;

/** The result of the `testNasConnection` action. */
export const testConnectionResult = z.object({
  ok: z.boolean(),
  storageAvailable: z.boolean(),
  message: z.string(),
});

export type TestConnectionResult = z.infer<typeof testConnectionResult>;
