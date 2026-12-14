import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { UIProvider } from "@/components/ui-provider";
import { loadTranslationCatalogs } from "@/lib/translation-catalogs";

/** Metadata for the application. */
export const metadata: Metadata = {
  description: "AI-assisted document scanning and archive management.",
  title: "AI-Assisted Scanner",
};

export const dynamic = "force-dynamic";

/**
 * Anti-flash script that resolves the theme before first paint.
 *
 * Reads the `dm.theme` cookie (read-only, no writes) and applies the
 * corresponding `data-theme` attribute to the `<html>` element.
 * When the cookie is absent or set to "system", the system preference
 * is used.
 */
const ANTI_FLASH_SCRIPT = `(function(){
  try {
    var m = document.cookie.match(/(?:^|;\\s*)dm\\.theme=([^;]*)/);
    var v = m ? m[1] : "";
    var dark;
    if (v === "dark") { dark = true; }
    else if (v === "light") { dark = false; }
    else { dark = window.matchMedia("(prefers-color-scheme: dark)").matches; }
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  } catch(e) {}
})();`;

/**
 * Wraps every page in the document structure.
 *
 * @param children - The page content.
 * @returns The HTML document.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const catalogs = await loadTranslationCatalogs();

  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: ANTI_FLASH_SCRIPT }} />
        <UIProvider catalogs={catalogs}>{children}</UIProvider>
      </body>
    </html>
  );
}
