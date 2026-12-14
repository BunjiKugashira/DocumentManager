"use client";

import { Nav } from "@/components/nav";
import { useUI } from "@/components/ui-provider";
import { t } from "@/lib/i18n";

/**
 * Renders the queue placeholder page.
 *
 * @returns The queue page.
 */
export default function QueuePage() {
  const { locale } = useUI();

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">{t(locale, "nav.queue")}</h1>
        <p className="mt-2 text-sm text-muted">
          {t(locale, "dashboard.milestone")}
        </p>
      </main>
    </div>
  );
}