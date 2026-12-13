import { describe, expect, it } from "vitest";

import { healthResponseSchema } from "./health-response";

describe("health response validation", () => {
  it("accepts the documented success response", () => {
    expect(healthResponseSchema.safeParse({ status: "ok" }).success).toBe(true);
  });

  it("rejects missing, unexpected, and extra fields", () => {
    for (const response of [{}, { status: "down" }, { status: "ok", extra: true }]) {
      expect(healthResponseSchema.safeParse(response).success).toBe(false);
    }
  });
});
