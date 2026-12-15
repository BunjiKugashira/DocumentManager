import { DEFAULT_LOCALE, type TranslationCatalogs } from "./catalog-types";

/** The locales the user interface is available in. */
export type SupportedLocale = string;

/** A stable key shared by every available locale catalog. */
export type TranslationKey = string;

/**
 * Detects the preferred UI locale from a browser's language list.
 *
 * @param navigatorLanguages - The ordered language tags, as exposed by
 *   `navigator.languages`. May be empty.
 * @returns "de" when any language tag denotes German, otherwise the "en"
 *   fallback.
 */
export function detectLocaleFromNavigator(
  navigatorLanguages: readonly string[],
  availableLocales: readonly SupportedLocale[],
): SupportedLocale {
  for (const language of navigatorLanguages) {
    const normalized = language.trim().replaceAll("-", "_").toLowerCase();
    const exactMatch = availableLocales.find(
      (locale) => locale.toLowerCase() === normalized,
    );
    if (exactMatch) {
      return exactMatch;
    }

    const languageMatch = availableLocales.find(
      (locale) => locale.split("_")[0].toLowerCase() === normalized.split("_")[0],
    );
    if (languageMatch) {
      return languageMatch;
    }
  }
  if (!availableLocales.includes(DEFAULT_LOCALE)) {
    throw new Error(`Fallback locale ${DEFAULT_LOCALE} is not available`);
  }
  return DEFAULT_LOCALE;
}

/**
 * Resolves a translation key to its localized value.
 *
 * @param locale - The supported locale to translate into.
 * @param key - The translation key to look up.
 * @returns The localized value.
 */
export function t(
  catalogs: TranslationCatalogs,
  locale: SupportedLocale,
  key: TranslationKey,
): string {
  const translation = catalogs[locale]?.[key];
  if (translation === undefined) {
    throw new Error(`Missing translation for ${locale}:${key}`);
  }
  return translation;
}
