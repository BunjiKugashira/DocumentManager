"use client";

import { useState } from "react";

import { CookieBanner } from "@/components/cookie-banner";
import { Nav } from "@/components/nav";
import { StatusCard } from "@/components/status-card";
import { useUI } from "@/components/ui-provider";
import { healthResponseSchema } from "@/lib/health-response";
import { t } from "@/lib/i18n";

import { checkDatabase } from "./database-action";

/**
 * Renders the application dashboard with status cards, database check,
 * and the cookie consent banner.
 *
 * @returns The dashboard page.
 */
export default function Home() {
  const { locale } = useUI();
  const [dbMessage, setDbMessage] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleCheckDatabase() {
    setChecking(true);
    setDbMessage("");
    try {
      const response = await checkDatabase();
      if (!healthResponseSchema.safeParse(response).success) {
        setDbMessage(t(locale, "dashboard.dbFail"));
        return;
      }
      setDbMessage(t(locale, "dashboard.dbOk"));
    } catch {
      setDbMessage(t(locale, "dashboard.dbFail"));
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {t(locale, "dashboard.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {t(locale, "dashboard.lead")}
        </p>

        {/* Subsystem status cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <StatusCard
            labelKey="status.scanner"
            detailKey="status.scannerDetail"
            locale={locale}
          />
          <StatusCard
            labelKey="status.reading"
            detailKey="status.readingDetail"
            locale={locale}
          />
          <StatusCard
            labelKey="status.classification"
            detailKey="status.classificationDetail"
            locale={locale}
          />
          <StatusCard
            labelKey="status.storage"
            detailKey="status.storageDetail"
            locale={locale}
          />
        </div>

        {/* Database check */}
        <section className="mt-8">
          <button
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            disabled={checking}
            onClick={handleCheckDatabase}
            type="button"
          >
            {checking ? t(locale, "dashboard.dbChecking") : t(locale, "dashboard.dbCheck")}
          </button>
          <p aria-live="polite" className="mt-2 text-sm">
            {dbMessage}
          </p>
        </section>

        {/* Primary scan action (placeholder) */}
        <section className="mt-8">
          <button
            className="rounded border border-border px-4 py-2 text-sm font-medium text-muted disabled:opacity-50"
            disabled
            type="button"
          >
            {t(locale, "dashboard.scanAction")}
          </button>
        </section>

        {/* Milestone note */}
        <p className="mt-8 text-xs text-muted">
          {t(locale, "dashboard.milestone")}
        </p>
      </main>

      <CookieBanner />
    </div>
  );
}
