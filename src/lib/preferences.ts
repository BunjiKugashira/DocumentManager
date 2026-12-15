import { DEFAULT_LOCALE } from "./catalog-types";
import {
  clearAllAppCookies,
  COOKIE_NAMES,
  getCookie,
  setCookie,
} from "./cookies";
import type { SupportedLocale } from "./i18n";

/** The themes the user interface can render. */
export type Theme = "system" | "light" | "dark";

/** The state of the user's cookie consent. */
export type Consent = "unset" | "granted";

/** The resolved user preferences read from storage or defaults. */
export interface Preferences {
  consent: Consent;
  locale: SupportedLocale;
  theme: Theme;
}

const PREFS_MAX_AGE_DAYS = 365;

function isValidLocale(
  value: string | null,
  availableLocales: readonly SupportedLocale[],
): value is SupportedLocale {
  return value !== null && availableLocales.includes(value);
}

function isValidTheme(value: string | null): value is Theme {
  return value === "system" || value === "light" || value === "dark";
}

/**
 * Reads the user preferences, falling back to the documented defaults.
 *
 * @returns The resolved preferences.
 */
export function readPreferences(
  availableLocales: readonly SupportedLocale[],
): Preferences {
  const storedLocale = getCookie(COOKIE_NAMES.locale);
  const storedTheme = getCookie(COOKIE_NAMES.theme);

  return {
    consent: getCookie(COOKIE_NAMES.consent) === "granted" ? "granted" : "unset",
    locale: isValidLocale(storedLocale, availableLocales)
      ? storedLocale
      : DEFAULT_LOCALE,
    theme: isValidTheme(storedTheme) ? storedTheme : "system",
  };
}

/**
 * Records consent to store preferences and persists the locale and theme.
 *
 * @param locale - The locale to persist.
 * @param theme - The theme to persist.
 */
export function grantConsent(locale: SupportedLocale, theme: Theme): void {
  setCookie(COOKIE_NAMES.consent, "granted", PREFS_MAX_AGE_DAYS);
  setCookie(COOKIE_NAMES.locale, locale, PREFS_MAX_AGE_DAYS);
  setCookie(COOKIE_NAMES.theme, theme, PREFS_MAX_AGE_DAYS);
}

/**
 * Revokes consent and removes every application-owned cookie.
 */
export function revokeConsent(): void {
  clearAllAppCookies();
}

/**
 * Updates the persisted locale when consent has been granted.
 *
 * @param locale - The locale to store.
 * @param consented - Whether consent has been granted.
 */
export function setLocale(locale: SupportedLocale, consented: boolean): void {
  if (!consented) {
    return;
  }

  setCookie(COOKIE_NAMES.locale, locale, PREFS_MAX_AGE_DAYS);
}

/**
 * Updates the persisted theme when consent has been granted.
 *
 * @param theme - The theme to store.
 * @param consented - Whether consent has been granted.
 */
export function setTheme(theme: Theme, consented: boolean): void {
  if (!consented) {
    return;
  }

  setCookie(COOKIE_NAMES.theme, theme, PREFS_MAX_AGE_DAYS);
}
