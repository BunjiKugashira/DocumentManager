import { z } from "zod";

/** The result returned by the `retryFailedJob` action. */
export const retryResultSchema = z
  .object({
    status: z.enum(["ok", "error"]),
  })
  .strict();
