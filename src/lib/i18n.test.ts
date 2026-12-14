import { describe, expect, it } from "vitest";

import { defaultCatalogs } from "./default-catalogs";
import { detectLocaleFromNavigator, t, type TranslationKey } from "./i18n";

describe("locale detection", () => {
  it("matches browser language tags to discovered locale identifiers", () => {
    expect(
      detectLocaleFromNavigator(["de-DE", "en-US"], ["en_GB", "de_DE"]),
    ).toBe("de_DE");
    expect(detectLocaleFromNavigator(["de"], ["en_GB", "de_DE"])).toBe("de_DE");
  });

  it("falls back to the default locale when no available language matches", () => {
    expect(
      detectLocaleFromNavigator(["fr", "es"], ["en_GB", "de_DE"]),
    ).toBe("en_GB");
    expect(detectLocaleFromNavigator([], ["en_GB", "de_DE"])).toBe("en_GB");
  });
});

describe("translation catalogs", () => {
  it("provides a non-empty value for every key in both default locales", () => {
    const enKeys = Object.keys(defaultCatalogs.en_GB);
    expect(enKeys.length).toBeGreaterThan(0);

    for (const key of enKeys) {
      const typedKey = key as TranslationKey;
      expect(typeof defaultCatalogs.en_GB[typedKey]).toBe("string");
      expect(defaultCatalogs.en_GB[typedKey].length).toBeGreaterThan(0);

      expect(typeof defaultCatalogs.de_DE[typedKey]).toBe("string");
      expect(defaultCatalogs.de_DE[typedKey].length).toBeGreaterThan(0);
    }
  });

  it("exposes an identical key set in both locales", () => {
    expect(Object.keys(defaultCatalogs.de_DE).sort()).toEqual(
      Object.keys(defaultCatalogs.en_GB).sort(),
    );
  });

  it("resolves distinct localized values", () => {
    expect(t(defaultCatalogs, "en_GB", "app.title")).toBe("AI-Assisted Scanner");
    expect(t(defaultCatalogs, "de_DE", "app.title")).toBe("KI-gestützter Scanner");
    expect(t(defaultCatalogs, "de_DE", "common.ok")).toBe("In Ordnung");
    expect(t(defaultCatalogs, "en_GB", "common.ok")).toBe("OK");
  });
});
