import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@prisma/adapter-pg", () => ({
  PrismaPg: vi.fn(),
}));

vi.mock("server-only", () => ({}));

const configMock = vi.hoisted(() => ({
  clearStorageConfig: vi.fn(),
  getStorageConfig: vi.fn(),
  upsertStorageConfig: vi.fn(),
}));
const adapterMock = vi.hoisted(() => ({
  checkStorageAvailability: vi.fn(),
}));

vi.mock("@/lib/storage/config", () => configMock);
vi.mock("@/lib/storage/adapter", () => adapterMock);

import {
  getNasSettingsStatus,
  removeNasSettings,
  saveNasSettings,
  testNasConnection,
} from "./settings-action";

const validInput = {
  credential: "secret",
  host: "nas.local",
  port: 445,
  rootPath: "/nas-archive",
  share: "documents",
  username: "docuser",
};

describe("settings-action", () => {
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    log = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("saveNasSettings returns ok for valid input and logs no secret", async () => {
    configMock.upsertStorageConfig.mockResolvedValue({
      rootPath: "/nas-archive",
      host: "nas.local",
      port: 445,
      share: "documents",
      username: "docuser",
      iv: "iv",
      authTag: "tag",
      ciphertext: "ct",
    });
    adapterMock.checkStorageAvailability.mockResolvedValue({ status: "ok", destination: "/nas-archive" });
    const result = await saveNasSettings(validInput);
    expect(result).toEqual({ ok: true, message: "" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
  });

  it("saveNasSettings rejects invalid input without leaking", async () => {
    const result = await saveNasSettings({
      credential: "",
      host: "",
      port: -1,
      rootPath: "",
      share: "",
      username: "",
    });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain("Zod");
  });

  it("saveNasSettings returns not-ok when storage is temporarily unavailable", async () => {
    adapterMock.checkStorageAvailability.mockResolvedValue({
      status: "temporary_failure",
      reason: "Storage root is not writable",
    });
    const result = await saveNasSettings(validInput);
    expect(result.ok).toBe(false);
    expect(result.message).toBe("Storage root is not writable");
  });

  it("getNasSettingsStatus returns unconfigured when nothing is stored", async () => {
    configMock.getStorageConfig.mockResolvedValue(null);
    const result = await getNasSettingsStatus();
    expect(result.configured).toBe(false);
  });

  it("getNasSettingsStatus never includes the encrypted credential", async () => {
    configMock.getStorageConfig.mockResolvedValue({
      rootPath: "/nas-archive",
      host: "nas.local",
      port: 445,
      share: "documents",
      username: "docuser",
      iv: "iv-value",
      authTag: "tag-value",
      ciphertext: "ct-value",
    });
    const result = await getNasSettingsStatus();
    expect(result.configured).toBe(true);
    expect(result.host).toBe("nas.local");
    expect(JSON.stringify(result)).not.toContain("iv-value");
    expect(JSON.stringify(result)).not.toContain("ct-value");
  });

  it("testNasConnection returns the availability without persisting", async () => {
    adapterMock.checkStorageAvailability.mockResolvedValue({ status: "ok", destination: "/x" });
    const result = await testNasConnection();
    expect(result.ok).toBe(true);
    expect(configMock.upsertStorageConfig).not.toHaveBeenCalled();
  });

  it("removeNasSettings clears the stored configuration", async () => {
    configMock.clearStorageConfig.mockResolvedValue(undefined);
    const result = await removeNasSettings();
    expect(result).toEqual({ ok: true, message: "" });
    expect(configMock.clearStorageConfig).toHaveBeenCalled();
  });

  it("saveNasSettings logs a generic error, not the internal detail", async () => {
    configMock.upsertStorageConfig.mockRejectedValue(new Error("DB internal detail"));
    const result = await saveNasSettings(validInput);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain("DB internal detail");
  });
});
