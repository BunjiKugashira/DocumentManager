import { describe, expect, it } from "vitest";

import { resolveTheme, type ResolvedTheme } from "./theme";

describe("theme resolution", () => {
  it("honors an explicit light or dark choice", () => {
    expect(resolveTheme("light", "dark")).toBe("light");
    expect(resolveTheme("dark", "light")).toBe("dark");
  });

  it("follows the system scheme when the preference is system", () => {
    const system: ResolvedTheme = "dark";
    expect(resolveTheme("system", system)).toBe("dark");
    expect(resolveTheme("system", "light")).toBe("light");
  });
});
