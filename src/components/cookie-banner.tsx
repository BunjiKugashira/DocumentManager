"use client";

import { useState } from "react";

import { BrowserInstructions } from "./browser-instructions";
import { useTranslation, useUI } from "./ui-provider";

/**
 * Renders the cookie consent banner shown until the user makes a choice.
 *
 * @returns The banner element or null when consent has been resolved.
 */
export function CookieBanner() {
  const { locale, consent, bannerDismissed, grant, dismissBanner } = useUI();
  const t = useTranslation();
  const [showHelp, setShowHelp] = useState(false);

  if (consent === "granted" || bannerDismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label={t("banner.title")}
      className="border-t border-border bg-surface px-4 py-4"
    >
      <div className="mx-auto max-w-3xl">
        <h2 className="text-base font-semibold">{t("banner.title")}</h2>
        <p className="mt-1 text-sm text-muted">{t("banner.lead")}</p>

        <div className="mt-3 flex flex-wrap gap-3">
          <button
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            onClick={grant}
            type="button"
          >
            {t("banner.allow")}
          </button>
          <button
            className="rounded border border-border px-4 py-2 text-sm font-medium hover:bg-border"
            onClick={dismissBanner}
            type="button"
          >
            {t("banner.decline")}
          </button>
          <button
            className="text-sm text-accent underline underline-offset-2"
            onClick={() => setShowHelp((v) => !v)}
            type="button"
            aria-expanded={showHelp}
          >
            {t("banner.help")}
          </button>
        </div>

        {showHelp && <BrowserInstructions locale={locale} />}
      </div>
    </div>
  );
}
