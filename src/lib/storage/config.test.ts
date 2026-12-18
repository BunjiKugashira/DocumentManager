import { beforeEach, describe, expect, it, vi } from "vitest";

const { storageConfigStore } = vi.hoisted(() => ({
  storageConfigStore: { rows: [] as Array<Record<string, unknown>> },
}));

vi.mock("@prisma/adapter-pg", () => ({
  PrismaPg: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("../../generated/prisma/client", () => ({
  PrismaClient: class MockPrismaClient {
    storageConfig: {
      create(args: { data: Record<string, unknown> }): Promise<Record<string, unknown>>;
      deleteMany(): Promise<void>;
      findFirst(): Promise<Record<string, unknown> | null>;
      update(args: { data: Record<string, unknown>; id: string }): Promise<Record<string, unknown>>;
    };

    constructor() {
      this.storageConfig = {
        async create({ data }: { data: Record<string, unknown> }) {
          const row = { id: `id-${storageConfigStore.rows.length}`, ...data };
          storageConfigStore.rows.push(row);
          return row;
        },
        async deleteMany() {
          storageConfigStore.rows.length = 0;
        },
        async findFirst() {
          return storageConfigStore.rows[0] ?? null;
        },
        async update({ data, id }: { data: Record<string, unknown>; id: string }) {
          const idx = storageConfigStore.rows.findIndex((r) => r.id === id);
          if (idx === -1) throw new Error("not found");
          const row = { ...storageConfigStore.rows[idx], ...data };
          storageConfigStore.rows[idx] = row;
          return row;
        },
      };
    }

    async $disconnect(): Promise<void> {}
  },
}));

import {
  clearStorageConfig,
  decryptCredential,
  encryptCredential,
  getStorageConfig,
  upsertStorageConfig,
} from "./config";

const TEST_KEY = "a".repeat(64);

describe("encryptCredential / decryptCredential (round-trip)", () => {
  beforeEach(() => {
    process.env.STORAGE_CREDENTIALS_KEY = TEST_KEY;
    process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
  });
  it("encrypts to base64 ciphertext and decrypts back to the same value", () => {
    const { ciphertext, iv, tag } = encryptCredential("hunter2");
    expect(ciphertext).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(iv).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(tag).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(decryptCredential(ciphertext, iv, tag)).toBe("hunter2");
  });

  it("produces different ciphertexts for the same password (random IV)", () => {
    const a = encryptCredential("same");
    const b = encryptCredential("same");
    expect(a.ciphertext).not.toBe(b.ciphertext);
    expect(a.iv).not.toBe(b.iv);
    expect(decryptCredential(b.ciphertext, b.iv, b.tag)).toBe("same");
  });

  it("rejects decryption when the ciphertext has been tampered with", () => {
    const { ciphertext, iv, tag } = encryptCredential("secret");
    const tampered =
      ciphertext[0] === "A" ? `B${ciphertext.slice(1)}` : `A${ciphertext.slice(1)}`;
    expect(() => decryptCredential(tampered, iv, tag)).toThrow();
  });
});

describe("storage config CRUD", () => {
  beforeEach(() => {
    process.env.STORAGE_CREDENTIALS_KEY = TEST_KEY;
    process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
    storageConfigStore.rows.length = 0;
  });
  it("upserts and then reads back the same config", async () => {
    await upsertStorageConfig({
      host: "nas.local",
      port: 445,
      rootPath: "/nas-archive",
      share: "documents",
      username: "docuser",
      credential: "topsecret",
    });
    const config = await getStorageConfig();
    expect(config).not.toBeNull();
    expect(config!.host).toBe("nas.local");
    expect(config!.port).toBe(445);
    expect(config!.rootPath).toBe("/nas-archive");
    expect(config!.share).toBe("documents");
    expect(config!.username).toBe("docuser");
    expect(
      decryptCredential(config!.ciphertext, config!.iv, config!.authTag),
    ).toBe("topsecret");
  });

  it("returns null when no config exists and clear empties it", async () => {
    await upsertStorageConfig({
      rootPath: "/x",
      credential: "abc",
    });
    await clearStorageConfig();
    expect(await getStorageConfig()).toBeNull();
  });
});
