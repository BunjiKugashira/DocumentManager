"use server";

import { checkDatabaseHealth } from "../lib/database-health";

/**
 * Checks database connectivity.
 *
 * @returns Whether the database is available.
 */
export async function checkDatabase(): Promise<{ status: "ok" | "unavailable" }> {
  try {
    await checkDatabaseHealth();
    return { status: "ok" };
  } catch {
    console.error("Database health check failed");
    return { status: "unavailable" };
  }
}
