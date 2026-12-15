// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { clearAllAppCookies, COOKIE_NAMES, getCookie } from "./cookies";
import {
  grantConsent,
  readPreferences,
  revokeConsent,
  setLocale,
  setTheme,
} from "./preferences";

describe("preferences", () => {
  beforeEach(() => {
    clearAllAppCookies();
    document.cookie = "";
  });

  afterEach(() => {
    clearAllAppCookies();
    document.cookie = "";
  });

  it("defaults to English, system theme, and unset consent", () => {
    const prefs = readPreferences(["en_GB", "de_DE"]);
    expect(prefs.locale).toBe("en_GB");
    expect(prefs.theme).toBe("system");
    expect(prefs.consent).toBe("unset");
  });

  it("reads persisted values when consent has been granted", () => {
    document.cookie = `${COOKIE_NAMES.consent}=granted; path=/`;
    document.cookie = `${COOKIE_NAMES.locale}=de_DE; path=/`;
    document.cookie = `${COOKIE_NAMES.theme}=dark; path=/`;

    const prefs = readPreferences(["en_GB", "de_DE"]);
    expect(prefs.locale).toBe("de_DE");
    expect(prefs.theme).toBe("dark");
    expect(prefs.consent).toBe("granted");
  });

  it("persists locale and theme when consent is granted", () => {
    grantConsent("de_DE", "dark");

    expect(getCookie(COOKIE_NAMES.consent)).toBe("granted");
    expect(getCookie(COOKIE_NAMES.locale)).toBe("de_DE");
    expect(getCookie(COOKIE_NAMES.theme)).toBe("dark");
  });

  it("does not write any cookie when the locale or theme changes without consent", () => {
    expect(document.cookie).toBe("");

    setLocale("de_DE", false);
    setTheme("dark", false);

    expect(document.cookie).toBe("");
  });

  it("persists locale and theme changes while consented", () => {
    grantConsent("en_GB", "system");

    setLocale("de_DE", true);
    setTheme("light", true);

    expect(getCookie(COOKIE_NAMES.locale)).toBe("de_DE");
    expect(getCookie(COOKIE_NAMES.theme)).toBe("light");
  });

  it("clears every application cookie when consent is revoked", () => {
    grantConsent("de_DE", "dark");
    expect(getCookie(COOKIE_NAMES.consent)).toBe("granted");

    revokeConsent();

    expect(getCookie(COOKIE_NAMES.consent)).toBeNull();
    expect(getCookie(COOKIE_NAMES.locale)).toBeNull();
    expect(getCookie(COOKIE_NAMES.theme)).toBeNull();
  });
});
