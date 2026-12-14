"use client";

import { BrowserInstructions } from "@/components/browser-instructions";
import { CookieBanner } from "@/components/cookie-banner";
import { Nav } from "@/components/nav";
import { useUI } from "@/components/ui-provider";
import type { SupportedLocale, TranslationKey } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import type { Theme } from "@/lib/preferences";

/** The selectable locales shown on the settings page. */
const LOCALES: ReadonlyArray<{ label: string; value: SupportedLocale }> = [
  { label: "Deutsch", value: "de" },
  { label: "English", value: "en" },
];

/** The selectable theme preferences shown on the settings page. */
const THEME_OPTIONS: ReadonlyArray<{ key: TranslationKey; value: Theme }> = [
  { key: "settings.theme.system", value: "system" },
  { key: "settings.theme.light", value: "light" },
  { key: "settings.theme.dark", value: "dark" },
];

/**
 * Renders the settings area for language, theme, and cookie consent.
 *
 * @returns The settings page.
 */
export default function SettingsPage() {
  const { locale, theme, consent, setLocale, setTheme, grant, revoke } = useUI();

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {t(locale, "settings.title")}
        </h1>

        {/* Language */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">{t(locale, "settings.language")}</h2>
          <p className="mt-1 text-sm text-muted">{t(locale, "settings.language.lead")}</p>
          <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={t(locale, "settings.language")}>
            {LOCALES.map((l) => (
              <button
                key={l.value}
                aria-checked={locale === l.value}
                role="radio"
                className={`rounded border px-4 py-2 text-sm font-medium ${
                  locale === l.value
                    ? "border-accent bg-accent text-white"
                    : "border-border hover:bg-border"
                }`}
                onClick={() => setLocale(l.value)}
                type="button"
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        {/* Theme */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">{t(locale, "settings.theme")}</h2>
          <p className="mt-1 text-sm text-muted">{t(locale, "settings.theme.lead")}</p>
          <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={t(locale, "settings.theme")}>
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                aria-checked={theme === opt.value}
                role="radio"
                className={`rounded border px-4 py-2 text-sm font-medium ${
                  theme === opt.value
                    ? "border-accent bg-accent text-white"
                    : "border-border hover:bg-border"
                }`}
                onClick={() => setTheme(opt.value)}
                type="button"
              >
                {t(locale, opt.key)}
              </button>
            ))}
          </div>
        </section>

        {/* Consent */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">{t(locale, "settings.cookies")}</h2>
          <p className="mt-1 text-sm text-muted">{t(locale, "settings.cookies.lead")}</p>
          <div className="mt-3 flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                consent === "granted"
                  ? "bg-ok-bg text-ok-fg"
                  : "bg-warn-bg text-warn-fg"
              }`}
            >
              <span aria-hidden="true" className="size-2 rounded-full bg-current" />
              {t(locale, "settings.cookies.status")}: {consent === "granted" ? t(locale, "settings.cookies.granted") : t(locale, "settings.cookies.unset")}
            </span>
            {consent === "granted" ? (
              <button
                className="rounded border border-border px-4 py-2 text-sm font-medium hover:bg-border"
                onClick={revoke}
                type="button"
              >
                {t(locale, "settings.cookies.revoke")}
              </button>
            ) : (
              <button
                className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                onClick={grant}
                type="button"
              >
                {t(locale, "settings.cookies.grant")}
              </button>
            )}
          </div>
        </section>

        {/* Browser instructions */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">{t(locale, "settings.cookies.help")}</h2>
          <p className="mt-1 text-sm text-muted">{t(locale, "settings.cookies.help.lead")}</p>
          <BrowserInstructions locale={locale} />
        </section>
      </main>

      <CookieBanner />
    </div>
  );
}