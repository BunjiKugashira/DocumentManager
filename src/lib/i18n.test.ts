import { describe, expect, it } from "vitest";

import { detectLocaleFromNavigator, t, type TranslationKey } from "./i18n";
import { translations } from "./translations";

describe("locale detection", () => {
  it("prefers German when the browser lists a German language first", () => {
    expect(detectLocaleFromNavigator(["de-DE", "en-US"])).toBe("de");
    expect(detectLocaleFromNavigator(["de"])).toBe("de");
  });

  it("falls back to English when no German language is listed", () => {
    expect(detectLocaleFromNavigator(["en-US", "en-GB"])).toBe("en");
    expect(detectLocaleFromNavigator(["fr", "es"])).toBe("en");
    expect(detectLocaleFromNavigator([])).toBe("en");
  });
});

describe("translation catalogs", () => {
  it("provides a non-empty value for every key in both locales", () => {
    const enKeys = Object.keys(translations.en);
    expect(enKeys.length).toBeGreaterThan(0);

    for (const key of enKeys) {
      const typedKey = key as TranslationKey;
      expect(typeof translations.en[typedKey]).toBe("string");
      expect(translations.en[typedKey].length).toBeGreaterThan(0);

      expect(typeof translations.de[typedKey]).toBe("string");
      expect(translations.de[typedKey].length).toBeGreaterThan(0);
    }
  });

  it("exposes an identical key set in both locales", () => {
    expect(Object.keys(translations.de).sort()).toEqual(
      Object.keys(translations.en).sort(),
    );
  });

  it("resolves distinct localized values", () => {
    expect(t("en", "app.title")).toBe("AI-Assisted Scanner");
    expect(t("de", "app.title")).toBe("KI-gestützter Scanner");
    expect(t("de", "common.ok")).toBe("In Ordnung");
    expect(t("en", "common.ok")).toBe("OK");
  });
});
