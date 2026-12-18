"use client";

import { BrowserInstructions } from "@/components/browser-instructions";
import { CookieBanner } from "@/components/cookie-banner";
import { Nav } from "@/components/nav";
import { useTranslation, useUI } from "@/components/ui-provider";
import type { TranslationKey } from "@/lib/i18n";
import type { Theme } from "@/lib/preferences";

import { NasSettingsSection } from "./nas-settings-section";

interface SettingsCategoryProps {
  children: React.ReactNode;
  description?: string;
  id: string;
  title: string;
}

/** A titled module category that groups related settings sections. */
function SettingsCategory(props: SettingsCategoryProps) {
  return (
    <section className="mt-10" aria-labelledby={props.id}>
      <h2 className="text-lg font-semibold" id={props.id}>
        {props.title}
      </h2>
      {props.description ? (
        <p className="mt-1 text-sm text-muted">{props.description}</p>
      ) : null}
      <div className="mt-4 space-y-8">{props.children}</div>
    </section>
  );
}

/** The selectable theme preferences shown on the settings page. */
const THEME_OPTIONS: ReadonlyArray<{ key: TranslationKey; value: Theme }> = [
  { key: "settings.theme.system", value: "system" },
  { key: "settings.theme.light", value: "light" },
  { key: "settings.theme.dark", value: "dark" },
];

const LOCALE_LABELS: Readonly<Record<string, string>> = {
  de_DE: "Deutsch",
  en_GB: "English",
};

function getLocaleLabel(locale: string): string {
  const knownLabel = LOCALE_LABELS[locale];
  if (knownLabel) {
    return knownLabel;
  }

  const languageTag = locale.replaceAll("_", "-");
  return (
    new Intl.DisplayNames([languageTag], { type: "language" }).of(
      languageTag.split("-")[0],
    ) ?? locale
  );
}

/**
 * Renders the settings area for language, theme, and cookie consent.
 *
 * @returns The settings page.
 */
export default function SettingsPage() {
  const {
    locale,
    availableLocales,
    theme,
    consent,
    setLocale,
    setTheme,
    grant,
    revoke,
  } = useUI();
  const t = useTranslation();

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {t("settings.title")}
        </h1>

        {/* General (appearance, language, cookies) */}
        <SettingsCategory
          description={t("settings.category.general.description")}
          id="category-general"
          title={t("settings.category.general")}
        >
          {/* Language */}
          <section>
            <h3 className="text-base font-semibold">{t("settings.language")}</h3>
          <p className="mt-1 text-sm text-muted">{t("settings.language.lead")}</p>
          <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={t("settings.language")}>
            {availableLocales.map((value) => (
              <button
                key={value}
                aria-checked={locale === value}
                role="radio"
                className={`rounded border px-4 py-2 text-sm font-medium ${
                  locale === value
                    ? "border-accent bg-accent text-white"
                    : "border-border hover:bg-border"
                }`}
                onClick={() => setLocale(value)}
                type="button"
              >
                {getLocaleLabel(value)}
              </button>
            ))}
          </div>
        </section>

          {/* Theme */}
          <section>
            <h3 className="text-base font-semibold">{t("settings.theme")}</h3>
            <p className="mt-1 text-sm text-muted">{t("settings.theme.lead")}</p>
            <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={t("settings.theme")}>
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
                  {t(opt.key)}
                </button>
              ))}
            </div>
          </section>

          {/* Consent */}
          <section>
            <h3 className="text-base font-semibold">{t("settings.cookies")}</h3>
            <p className="mt-1 text-sm text-muted">{t("settings.cookies.lead")}</p>
            <div className="mt-3 flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                  consent === "granted"
                    ? "bg-ok-bg text-ok-fg"
                    : "bg-warn-bg text-warn-fg"
                }`}
              >
                <span aria-hidden="true" className="size-2 rounded-full bg-current" />
                {t("settings.cookies.status")}: {consent === "granted" ? t("settings.cookies.granted") : t("settings.cookies.unset")}
              </span>
              {consent === "granted" ? (
                <button
                  className="rounded border border-border px-4 py-2 text-sm font-medium hover:bg-border"
                  onClick={revoke}
                  type="button"
                >
                  {t("settings.cookies.revoke")}
                </button>
              ) : (
                <button
                  className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                  onClick={grant}
                  type="button"
                >
                  {t("settings.cookies.grant")}
                </button>
              )}
            </div>
          </section>

          {/* Browser instructions */}
          <section>
            <h3 className="text-base font-semibold">{t("settings.cookies.help")}</h3>
            <p className="mt-1 text-sm text-muted">{t("settings.cookies.help.lead")}</p>
            <BrowserInstructions locale={locale} />
          </section>
        </SettingsCategory>

        {/* NAS / storage */}
        <SettingsCategory
          description={t("settings.category.storage.description")}
          id="category-storage"
          title={t("settings.category.storage")}
        >
          <NasSettingsSection />
        </SettingsCategory>

        {/* Processing */}
        <SettingsCategory
          description={t("settings.category.processing.description")}
          id="category-processing"
          title={t("settings.category.processing")}
        >
          <section>
            <h3 className="text-base font-semibold">
              {t("settings.processing.agent")}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {t("settings.processing.agent.description")}
            </p>
          </section>
        </SettingsCategory>
      </main>

      <CookieBanner />
    </div>
  );
}