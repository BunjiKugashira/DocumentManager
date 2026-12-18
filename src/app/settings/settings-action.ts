"use server";

import { z } from "zod";

import {
  type NasMutationResult,
  nasMutationResult,
  type NasStatusResult,
  nasStatusResult,
  type TestConnectionResult,
  testConnectionResult,
} from "@/lib/settings-response";
import {
  checkStorageAvailability,
} from "@/lib/storage/adapter";
import {
  clearStorageConfig,
  getStorageConfig,
  upsertStorageConfig,
} from "@/lib/storage/config";

/** Input for `saveNasSettings`. */
const saveInputSchema = z.object({
  credential: z.string().min(1).max(512),
  host: z.string().min(1).max(253),
  port: z.number().int().min(1).max(65535),
  rootPath: z.string().min(1).max(1024),
  share: z.string().min(1).max(255),
  username: z.string().min(1).max(255),
});

function statusFromConfig(config: {
  host: string | null;
  port: number | null;
  rootPath: string;
  share: string | null;
  username: string | null;
}): NasStatusResult {
  return nasStatusResult.parse({
    configured: true,
    host: config.host,
    port: config.port,
    rootPath: config.rootPath,
    share: config.share,
    username: config.username,
    message: "",
  });
}

function noConfigStatus(): NasStatusResult {
  return nasStatusResult.parse({
    configured: false,
    host: null,
    port: null,
    rootPath: null,
    share: null,
    username: null,
    message: "",
  });
}

/**
 * Returns the NAS connection status (without any credentials).
 */
export async function getNasSettingsStatus(): Promise<NasStatusResult> {
  try {
    const config = await getStorageConfig();
    if (!config) {
      return noConfigStatus();
    }
    return statusFromConfig(config);
  } catch {
    console.error("Failed to load NAS status");
    return noConfigStatus();
  }
}

/**
 * Saves the NAS connection settings and verifies storage availability.
 * The credential is encrypted at rest and is never returned to the client.
 */
export async function saveNasSettings(input: unknown): Promise<NasMutationResult> {
  let parsed: z.infer<typeof saveInputSchema>;
  try {
    parsed = saveInputSchema.parse(input);
  } catch {
    return nasMutationResult.parse({ ok: false, message: "invalid" });
  }
  try {
    await upsertStorageConfig(parsed);
    const availability = await checkStorageAvailability();
    const message =
      availability.status === "ok"
        ? ""
        : (availability as { reason?: string }).reason ?? "";
    return nasMutationResult.parse({
      ok: availability.status === "ok",
      message,
    });
  } catch {
    console.error("Failed to save NAS settings");
    return nasMutationResult.parse({ ok: false, message: "failed" });
  }
}

/**
 * Tests the NAS connection by checking storage availability.
 */
export async function testNasConnection(): Promise<TestConnectionResult> {
  try {
    const availability = await checkStorageAvailability();
    const message = availability.status === "ok" ? "" : (availability as { reason?: string }).reason ?? "";
    return testConnectionResult.parse({
      ok: availability.status === "ok",
      storageAvailable: availability.status === "ok",
      message,
    });
  } catch {
    console.error("Failed to test NAS connection");
    return testConnectionResult.parse({
      ok: false,
      storageAvailable: false,
      message: "failed",
    });
  }
}

/**
 * Removes the persisted NAS connection settings.
 */
export async function removeNasSettings(): Promise<NasMutationResult> {
  try {
    await clearStorageConfig();
    return nasMutationResult.parse({ ok: true, message: "" });
  } catch {
    console.error("Failed to remove NAS settings");
    return nasMutationResult.parse({ ok: false, message: "failed" });
  }
}
