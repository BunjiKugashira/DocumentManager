"use client";

import { useState } from "react";

import type { TranslationKey } from "@/lib/i18n";

import { useTranslation } from "./ui-provider";

/** Browser names shown in the instructions. */
const BROWSERS: ReadonlyArray<{
  key: TranslationKey;
  name: string;
}> = [
  { key: "browser.firefox", name: "Firefox" },
  { key: "browser.chrome", name: "Chrome" },
  { key: "browser.edge", name: "Edge" },
  { key: "browser.safari", name: "Safari" },
  { key: "browser.brave", name: "Brave" },
  { key: "browser.samsung", name: "Samsung Internet" },
];

/**
 * Renders the site URL (copyable) and per-browser instructions.
 *
 * @param locale - The active locale ("de" or "en").
 * @returns The browser instructions element.
 */
export function BrowserInstructions({ locale }: { locale: string }) {
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "—";
  const t = useTranslation(locale);

  return (
    <div className="mt-4 rounded border border-border bg-background p-4 text-sm">
      <h3 className="font-semibold">
        {t("browser.siteAddress")}
      </h3>
      <div className="mt-2 flex items-center gap-2">
        <code className="rounded bg-surface px-2 py-1 text-xs">
          {origin || "—"}
        </code>
        <button
          className="rounded border border-border px-2 py-1 text-xs hover:bg-border"
          onClick={() => {
            void navigator.clipboard.writeText(origin).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
          type="button"
        >
          {t(copied ? "browser.copied" : "browser.copy")}
        </button>
      </div>

      <h3 className="mt-4 font-semibold">
        {t("browser.instructionsHeading")}
      </h3>
      <ul className="mt-2 space-y-2">
        {BROWSERS.map((browser) => (
          <li key={browser.name}>
            <strong>{browser.name}:</strong>{" "}
            {t(browser.key)}
          </li>
        ))}
      </ul>
    </div>
  );
}
