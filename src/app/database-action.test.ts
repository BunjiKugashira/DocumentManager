import { beforeEach, describe, expect, it, vi } from "vitest";

import { checkDatabaseHealth } from "../lib/database-health";
import { checkDatabase } from "./database-action";

vi.mock("../lib/database-health", () => ({
  checkDatabaseHealth: vi.fn(),
}));

describe("database server function", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("reports success when the database query succeeds", async () => {
    vi.mocked(checkDatabaseHealth).mockResolvedValue();

    await expect(checkDatabase()).resolves.toEqual({ status: "ok" });
    expect(checkDatabaseHealth).toHaveBeenCalledOnce();
  });

  it("reports and logs failure without exposing database errors", async () => {
    vi.mocked(checkDatabaseHealth).mockRejectedValue(new Error("internal details"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      await expect(checkDatabase()).resolves.toEqual({ status: "unavailable" });
      expect(log).toHaveBeenCalled();
      expect(JSON.stringify(log.mock.calls)).not.toContain("internal details");
    } finally {
      log.mockRestore();
    }
  });
});
