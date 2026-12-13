import { z } from "zod";

/** The successful result returned by the database health server function. */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
}).strict();
