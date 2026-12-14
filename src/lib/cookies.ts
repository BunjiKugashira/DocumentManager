/**
 * Names of the browser cookies the application may set. The application only
 * sets these after the user grants consent.
 */
export const COOKIE_NAMES = {
  consent: "dm.consent",
  locale: "dm.locale",
  theme: "dm.theme",
} as const;

/**
 * Reads the value of a cookie.
 *
 * @param name - The cookie name.
 * @returns The cookie value, or null when it is not present.
 */
export function getCookie(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }

  for (const pair of document.cookie.split("; ")) {
    const separator = pair.indexOf("=");
    if (separator < 0) {
      continue;
    }
    if (pair.slice(0, separator) === name) {
      return decodeURIComponent(pair.slice(separator + 1));
    }
  }

  return null;
}

/**
 * Persists a cookie scoped to the site path.
 *
 * The value must be readable again through {@link getCookie}.
 *
 * @param name - The cookie name.
 * @param value - The value to store.
 * @param maxAgeDays - The lifetime in days.
 */
export function setCookie(name: string, value: string, maxAgeDays: number): void {
  const maxAgeSeconds = Math.floor(maxAgeDays * 24 * 60 * 60);
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; samesite=lax`;
}

/**
 * Removes a cookie by expiring it.
 *
 * @param name - The cookie name.
 */
export function removeCookie(name: string): void {
  document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
}

/**
 * Removes every cookie the application may have set.
 *
 */
export function clearAllAppCookies(): void {
  for (const name of Object.values(COOKIE_NAMES)) {
    removeCookie(name);
  }
}
