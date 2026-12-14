import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { loadTranslationCatalogs } from "./translation-catalogs";

describe("translation catalogs", () => {
  let directory: string;

  afterEach(async () => {
    if (directory) {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("discovers every JSON locale catalog in the mounted directory", async () => {
    directory = await mkdtemp(path.join(tmpdir(), "document-manager-translations-"));
    await mkdir(path.join(directory, "nested"));
    await writeFile(
      path.join(directory, "en_GB.json"),
      JSON.stringify({ greeting: "Hello" }),
    );
    await writeFile(
      path.join(directory, "de_DE.json"),
      JSON.stringify({ greeting: "Hallo" }),
    );
    await writeFile(
      path.join(directory, "es_ES.json"),
      JSON.stringify({ greeting: "Hola" }),
    );
    await writeFile(path.join(directory, "notes.txt"), "not a catalog");
    await writeFile(
      path.join(directory, "nested", "fr_FR.json"),
      JSON.stringify({ greeting: "Bonjour" }),
    );

    await expect(loadTranslationCatalogs(directory)).resolves.toEqual({
      de_DE: { greeting: "Hallo" },
      en_GB: { greeting: "Hello" },
      es_ES: { greeting: "Hola" },
    });
  });

  it("rejects catalogs whose keys differ from the English fallback", async () => {
    directory = await mkdtemp(path.join(tmpdir(), "document-manager-translations-"));
    await writeFile(
      path.join(directory, "en_GB.json"),
      JSON.stringify({ greeting: "Hello" }),
    );
    await writeFile(
      path.join(directory, "de_DE.json"),
      JSON.stringify({ welcome: "Hallo" }),
    );

    await expect(loadTranslationCatalogs(directory)).rejects.toThrow(
      "Translation catalog de_DE.json must have the same keys as en_GB.json",
    );
  });

  it("requires the English fallback catalog", async () => {
    directory = await mkdtemp(path.join(tmpdir(), "document-manager-translations-"));
    await writeFile(
      path.join(directory, "de_DE.json"),
      JSON.stringify({ greeting: "Hallo" }),
    );

    await expect(loadTranslationCatalogs(directory)).rejects.toThrow(
      "Required translation catalog en_GB.json was not found",
    );
  });
});
