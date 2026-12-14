import type { Theme } from "./preferences";

/** The concrete color schemes the application can render. */
export type ResolvedTheme = "light" | "dark";

/**
 * Resolves a selected theme preference against the system color scheme.
 *
 * @param theme - The user's theme preference.
 * @param system - The operating system's color scheme.
 * @returns The concrete scheme to render: "dark" for dark, otherwise "light".
 */
export function resolveTheme(theme: Theme, system: ResolvedTheme): ResolvedTheme {
  if (theme === "light") {
    return "light";
  }
  if (theme === "dark") {
    return "dark";
  }

  return system;
}
