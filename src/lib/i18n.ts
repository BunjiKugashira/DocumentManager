import { translations } from "./translations";

/** The locales the user interface is available in. */
export type SupportedLocale = keyof typeof translations;

/** The translation keys shared by every supported locale. */
export type TranslationKey = keyof (typeof translations)["en"];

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
): SupportedLocale {
  return navigatorLanguages.some((tag) =>
    tag.trim().toLowerCase().startsWith("de"),
  )
    ? "de"
    : "en";
}

/**
 * Resolves a translation key to its localized value.
 *
 * @param locale - The supported locale to translate into.
 * @param key - The translation key to look up.
 * @returns The localized value.
 */
export function t(locale: SupportedLocale, key: TranslationKey): string {
  return translations[locale][key];
}
