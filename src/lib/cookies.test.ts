// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { clearAllAppCookies, COOKIE_NAMES, getCookie, setCookie } from "./cookies";

describe("cookie access", () => {
  beforeEach(() => {
    document.cookie = "";
  });

  afterEach(() => {
    document.cookie = "";
  });

  it("reads a cookie when present and returns null otherwise", () => {
    document.cookie = `${COOKIE_NAMES.locale}=de; path=/`;
    expect(getCookie(COOKIE_NAMES.locale)).toBe("de");
    expect(getCookie(COOKIE_NAMES.theme)).toBeNull();
  });

  it("persists a value readable by the cookie accessor", () => {
    setCookie(COOKIE_NAMES.theme, "dark", 365);

    expect(getCookie(COOKIE_NAMES.theme)).toBe("dark");
  });

  it("removes a cookie by expiring it", () => {
    document.cookie = `${COOKIE_NAMES.consent}=granted; path=/`;
    expect(getCookie(COOKIE_NAMES.consent)).toBe("granted");

    clearAllAppCookies();

    expect(getCookie(COOKIE_NAMES.consent)).toBeNull();
  });
});
