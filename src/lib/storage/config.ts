import "server-only";

import {
  type CipherGCM,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../generated/prisma/client";

/** AES-256-GCM uses 32-byte keys, 12-byte IVs and 16-byte auth tags. */
const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;

/** A persisted storage configuration row (without the decrypted credential). */
export interface StorageConfigRecord {
  authTag: string;
  ciphertext: string;
  host: string | null;
  iv: string;
  port: number | null;
  rootPath: string;
  share: string | null;
  username: string | null;
}

/** Input accepted by `upsertStorageConfig`. */
export interface StorageConfigInput {
  credential: string;
  host?: string | null;
  port?: number | null;
  rootPath: string;
  share?: string | null;
  username?: string | null;
}

/** Result of `encryptCredential`. */
export interface EncryptedCredential {
  ciphertext: string;
  iv: string;
  tag: string;
}

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL must be configured");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

async function withClient<T>(
  run: (prisma: PrismaClient) => Promise<T>,
): Promise<T> {
  const prisma = createClient();
  try {
    return await run(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Reads the operator-configured encryption key.
 *
 * The key is provided through the `STORAGE_CREDENTIALS_KEY` environment
 * variable. It must be 64 hex characters (32 bytes) or a base64 string
 * decoding to exactly 32 bytes. The value must never be logged.
 *
 * @returns A 32-byte Buffer.
 * @throws When the key is missing or malformed.
 */
function resolveKey(): Buffer {
  const raw = process.env.STORAGE_CREDENTIALS_KEY;
  if (!raw) {
    throw new Error("STORAGE_CREDENTIALS_KEY must be configured");
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  const decoded = Buffer.from(raw, "base64");
  if (decoded.length !== KEY_BYTES) {
    throw new Error(
      "STORAGE_CREDENTIALS_KEY must be 64 hex chars or base64 of 32 bytes",
    );
  }
  return decoded;
}

/**
 * Encrypts a credential value using AES-256-GCM.
 *
 * @param plaintext - The credential to encrypt.
 * @returns Base64-encoded ciphertext, IV and auth tag.
 */
export function encryptCredential(plaintext: string): EncryptedCredential {
  const key = resolveKey();
  const iv = randomBytes(IV_BYTES);
  const cipher: CipherGCM = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
  };
}

/**
 * Decrypts a credential produced by `encryptCredential`.
 *
 * @param ciphertext - Base64 ciphertext.
 * @param iv - Base64 IV.
 * @param tag - Base64 auth tag.
 * @returns The original plaintext.
 * @throws When the ciphertext or tag is invalid.
 */
export function decryptCredential(
  ciphertext: string,
  iv: string,
  tag: string,
): string {
  const key = resolveKey();
  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

/**
 * Returns the persisted storage configuration, if any.
 *
 * @returns The configuration row, or `null` when none is stored.
 */
export async function getStorageConfig(): Promise<StorageConfigRecord | null> {
  return withClient(async (prisma) => {
    const row = await prisma.storageConfig.findFirst(
      { orderBy: { createdAt: "asc" } },
    );
    if (!row) {
      return null;
    }
    return {
      authTag: row.authTag ?? "",
      ciphertext: row.ciphertext ?? "",
      host: row.host,
      iv: row.iv ?? "",
      port: row.port,
      rootPath: row.rootPath,
      share: row.share,
      username: row.username,
    };
  });
}

/**
 * Upserts the storage configuration row (singleton-style).
 *
 * @param input - The new configuration; `credential` is encrypted at rest.
 * @returns The persisted row (without the decrypted credential).
 */
export async function upsertStorageConfig(
  input: StorageConfigInput,
): Promise<StorageConfigRecord> {
  const { ciphertext, iv, tag } = encryptCredential(input.credential);
  return withClient(async (prisma) => {
    const existing = await prisma.storageConfig.findFirst({
      orderBy: { createdAt: "asc" },
    });
    const data = {
      authTag: tag,
      ciphertext,
      host: input.host ?? null,
      iv,
      port: input.port ?? null,
      rootPath: input.rootPath,
      share: input.share ?? null,
      username: input.username ?? null,
    };
    const row = existing
      ? await prisma.storageConfig.update({ where: { id: existing.id }, data })
      : await prisma.storageConfig.create({ data });
    return {
      authTag: row.authTag ?? "",
      ciphertext: row.ciphertext ?? "",
      host: row.host,
      iv: row.iv ?? "",
      port: row.port,
      rootPath: row.rootPath,
      share: row.share,
      username: row.username,
    };
  });
}

/**
 * Deletes all persisted storage configuration rows.
 */
export async function clearStorageConfig(): Promise<void> {
  await withClient(async (prisma) => {
    await prisma.storageConfig.deleteMany();
  });
}
