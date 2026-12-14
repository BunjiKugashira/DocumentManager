"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import type { SupportedLocale } from "@/lib/i18n";
import type { Consent, Theme } from "@/lib/preferences";
import {
  grantConsent,
  readPreferences,
  revokeConsent,
  setLocale as writeLocale,
  setTheme as writeTheme,
} from "@/lib/preferences";
import type { ResolvedTheme } from "@/lib/theme";
import { resolveTheme } from "@/lib/theme";

/** State managed by the UI provider. */
interface UIState {
  /** Whether the banner was dismissed this session. */
  bannerDismissed: boolean;
  /** Whether the user granted consent. */
  consent: Consent;
  /** Currently selected locale. */
  locale: SupportedLocale;
  /** Resolved light/dark value for rendering. */
  resolvedTheme: ResolvedTheme;
  /** Currently selected theme preference. */
  theme: Theme;
}

/** Actions exposed by the UI provider. */
interface UIActions {
  /** Dismisses the banner for the current session (no cookie written). */
  dismissBanner: () => void;
  /** Grants consent and persists all current settings. */
  grant: () => void;
  /** Revokes consent and clears all cookies. */
  revoke: () => void;
  /** Sets the active locale. Persists only when consent is granted. */
  setLocale: (locale: SupportedLocale) => void;
  /** Sets the theme preference. Persists only when consent is granted. */
  setTheme: (theme: Theme) => void;
}

export type UIContextValue = UIState & UIActions;

const UIContext = createContext<UIContextValue | null>(null);

/**
 * Hook to access the UI context (locale, theme, consent, actions).
 *
 * @returns The UI context value.
 * @throws If called outside of a `UIProvider`.
 */
export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (ctx === null) throw new Error("useUI must be used within a UIProvider");
  return ctx;
}

// --- System color scheme subscription ---

let cachedMq: MediaQueryList | null = null;

function getMediaQuery(): MediaQueryList {
  cachedMq ??= window.matchMedia("(prefers-color-scheme: dark)");
  return cachedMq;
}

function subscribeToSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = getMediaQuery();
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined") return false;
  return getMediaQuery().matches;
}

/**
 * Provides locale, theme, and consent state to the component tree.
 *
 * @param children - The components to wrap.
 * @returns The provider with context.
 */
export function UIProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  // Lazy-init state from preferences (no effect needed)
  const [prefs] = useState(readPreferences);
  const [locale, setLocaleState] = useState<SupportedLocale>(prefs.locale);
  const [theme, setThemeState] = useState<Theme>(prefs.theme);
  const [consent, setConsent] = useState<Consent>(prefs.consent);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Subscribe to system color scheme (no setState in effect body)
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemPrefersDark,
    getSystemPrefersDark,
  );

  // Derive resolved theme
  const resolvedTheme = useMemo<ResolvedTheme>(
    () => resolveTheme(theme, systemPrefersDark ? "dark" : "light"),
    [theme, systemPrefersDark],
  );

  // Apply resolved theme to DOM (side effect, no setState)
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme);
  }, [resolvedTheme]);

  // Apply locale to DOM
  useEffect(() => {
    document.documentElement.setAttribute("lang", locale);
  }, [locale]);

  const handleSetLocale = useCallback(
    (newLocale: SupportedLocale) => {
      setLocaleState(newLocale);
      writeLocale(newLocale, consent === "granted");
    },
    [consent],
  );

  const handleSetTheme = useCallback(
    (newTheme: Theme) => {
      setThemeState(newTheme);
      writeTheme(newTheme, consent === "granted");
    },
    [consent],
  );

  const handleGrant = useCallback(() => {
    grantConsent(locale, theme);
    setConsent("granted");
  }, [locale, theme]);

  const handleRevoke = useCallback(() => {
    revokeConsent();
    setConsent("unset");
  }, []);

  const handleDismissBanner = useCallback(() => {
    setBannerDismissed(true);
  }, []);

  const value = useMemo<UIContextValue>(
    () => ({
      bannerDismissed,
      consent,
      locale,
      resolvedTheme,
      theme,
      dismissBanner: handleDismissBanner,
      grant: handleGrant,
      revoke: handleRevoke,
      setLocale: handleSetLocale,
      setTheme: handleSetTheme,
    }),
    [
      bannerDismissed,
      consent,
      locale,
      resolvedTheme,
      theme,
      handleDismissBanner,
      handleGrant,
      handleRevoke,
      handleSetLocale,
      handleSetTheme,
    ],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}
