"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { TranslationKey } from "@/lib/i18n";
import { t } from "@/lib/i18n";

import { useUI } from "./ui-provider";

/** Navigation items shown in the header. */
const NAV_ITEMS: ReadonlyArray<{ href: string; key: TranslationKey }> = [
  { href: "/", key: "nav.dashboard" },
  { href: "/scan", key: "nav.scan" },
  { href: "/queue", key: "nav.queue" },
  { href: "/settings", key: "nav.settings" },
];

/**
 * Renders the responsive application header with navigation links.
 *
 * @returns The header navigation element.
 */
export function Nav() {
  const { locale } = useUI();
  const pathname = usePathname();

  return (
    <header className="border-b border-border bg-surface">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl items-center gap-1 px-4 py-3 sm:gap-2"
      >
        <span className="me-2 hidden text-sm font-semibold sm:inline">
          {t(locale, "app.title")}
        </span>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              className={`rounded px-2 py-1 text-sm transition-colors sm:px-3 ${
                active
                  ? "bg-accent text-white"
                  : "text-foreground hover:bg-border"
              }`}
              href={item.href}
              aria-current={active ? "page" : undefined}
            >
              {t(locale, item.key)}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
