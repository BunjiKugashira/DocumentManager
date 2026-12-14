import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import {
  DEFAULT_LOCALE,
  type TranslationCatalog,
  type TranslationCatalogs,
} from "./catalog-types";

export { DEFAULT_LOCALE };
export type { TranslationCatalog, TranslationCatalogs };

async function readCatalog(
  directory: string,
  filename: string,
): Promise<TranslationCatalog> {
  const contents: unknown = JSON.parse(
    await readFile(path.join(directory, filename), "utf8"),
  );
  if (
    typeof contents !== "object" ||
    contents === null ||
    Array.isArray(contents)
  ) {
    throw new Error(`Translation catalog ${filename} must be a JSON object`);
  }

  const catalog: Record<string, string> = {};
  for (const [key, value] of Object.entries(contents)) {
    if (!key || typeof value !== "string" || value.length === 0) {
      throw new Error(
        `Translation catalog ${filename} contains an invalid entry for ${key}`,
      );
    }
    catalog[key] = value;
  }
  if (Object.keys(catalog).length === 0) {
    throw new Error(`Translation catalog ${filename} must not be empty`);
  }
  return catalog;
}

function assertMatchingKeys(catalogs: Record<string, TranslationCatalog>): void {
  const fallbackKeys = Object.keys(catalogs[DEFAULT_LOCALE]).sort();
  for (const [locale, catalog] of Object.entries(catalogs)) {
    if (JSON.stringify(Object.keys(catalog).sort()) !== JSON.stringify(fallbackKeys)) {
      throw new Error(
        `Translation catalog ${locale}.json must have the same keys as ${DEFAULT_LOCALE}.json`,
      );
    }
  }
}

/**
 * Loads locale catalogs from the runtime translations directory.
 *
 * @param directory - The directory containing locale JSON files.
 * @returns Every valid catalog in the directory.
 * @throws If the fallback catalog is missing or any catalog is invalid.
 */
export async function loadTranslationCatalogs(
  directory = path.join(process.cwd(), "translations"),
): Promise<TranslationCatalogs> {
  const entries = await readdir(/* turbopackIgnore: true */ directory, {
    withFileTypes: true,
  });
  const catalogFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  if (!catalogFiles.includes(`${DEFAULT_LOCALE}.json`)) {
    throw new Error(
      `Required translation catalog ${DEFAULT_LOCALE}.json was not found`,
    );
  }

  const catalogs: Record<string, TranslationCatalog> = {};
  for (const filename of catalogFiles) {
    const locale = filename.slice(0, -".json".length);
    if (!/^[a-z]{2}(?:_[A-Z]{2})?$/.test(locale)) {
      throw new Error(`Invalid translation catalog filename: ${filename}`);
    }
    catalogs[locale] = await readCatalog(directory, filename);
  }

  assertMatchingKeys(catalogs);
  return catalogs;
}
