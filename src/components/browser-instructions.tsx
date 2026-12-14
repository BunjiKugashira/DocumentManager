"use client";

import { useState } from "react";

/** Browser names shown in the instructions. */
const BROWSERS: ReadonlyArray<{
  instructions: { de: string; en: string };
  name: string;
}> = [
  {
    instructions: {
      de: "Einstellungen → Datenschutz & Sicherheit → Cookies und Website-Daten → Hinzufügen…",
      en: "Settings → Privacy & Security → Cookies and Site Data → Add…",
    },
    name: "Firefox",
  },
  {
    instructions: {
      de: "Einstellungen → Datenschutz und Sicherheit → Cookies und andere website-Daten → Website-Standard verwalten → Hinzufügen",
      en: "Settings → Privacy and Security → Cookies and other site data → Manage exceptions → Add",
    },
    name: "Chrome",
  },
  {
    instructions: {
      de: "Einstellungen → Cookies und website-Zugriffsrechte → Cookies zulassen → Hinzufügen",
      en: "Settings → Cookies and site permissions → Allow cookies → Add",
    },
    name: "Edge",
  },
  {
    instructions: {
      de: "Einstellungen → Websites → Cookies → Website auswählen → Immer zulassen",
      en: "Settings → Websites → Cookies → Select site → Always Allow",
    },
    name: "Safari",
  },
  {
    instructions: {
      de: "Einstellungen → Datenschutz → Cookies → Site-Standard verwalten → Hinzufügen",
      en: "Settings → Privacy → Cookies → Manage site exceptions → Add",
    },
    name: "Brave",
  },
  {
    instructions: {
      de: "Einstellungen → Datenschutz → Cookies → Site-spezifisch → Hinzufügen",
      en: "Settings → Privacy → Cookies → Site-specific → Add",
    },
    name: "Samsung Internet",
  },
];

/**
 * Renders the site URL (copyable) and per-browser instructions.
 *
 * @param locale - The active locale ("de" or "en").
 * @returns The browser instructions element.
 */
export function BrowserInstructions({ locale }: { locale: "de" | "en" }) {
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "—";

  return (
    <div className="mt-4 rounded border border-border bg-background p-4 text-sm">
      <h3 className="font-semibold">
        {locale === "de" ? "Website-Adresse" : "Site address"}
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
          {copied
            ? locale === "de"
              ? "Kopiert"
              : "Copied"
            : locale === "de"
              ? "Kopieren"
              : "Copy"}
        </button>
      </div>

      <h3 className="mt-4 font-semibold">
        {locale === "de"
          ? "Browser-Anleitung (freiwillig)"
          : "Browser instructions (voluntary)"}
      </h3>
      <ul className="mt-2 space-y-2">
        {BROWSERS.map((browser) => (
          <li key={browser.name}>
            <strong>{browser.name}:</strong>{" "}
            {browser.instructions[locale]}
          </li>
        ))}
      </ul>
    </div>
  );
}
