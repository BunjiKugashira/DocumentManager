"use client";

import { useState } from "react";

import { CookieBanner } from "@/components/cookie-banner";
import { Nav } from "@/components/nav";
import { StatusCard } from "@/components/status-card";
import { useTranslation } from "@/components/ui-provider";
import { healthResponseSchema } from "@/lib/health-response";

import { checkDatabase } from "./database-action";

/**
 * Renders the application dashboard with status cards, database check,
 * and the cookie consent banner.
 *
 * @returns The dashboard page.
 */
export default function Home() {
  const t = useTranslation();
  const [dbMessage, setDbMessage] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleCheckDatabase() {
    setChecking(true);
    setDbMessage("");
    try {
      const response = await checkDatabase();
      if (!healthResponseSchema.safeParse(response).success) {
        setDbMessage(t("dashboard.dbFail"));
        return;
      }
      setDbMessage(t("dashboard.dbOk"));
    } catch {
      setDbMessage(t("dashboard.dbFail"));
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {t("dashboard.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {t("dashboard.lead")}
        </p>

        {/* Subsystem status cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <StatusCard
            labelKey="status.scanner"
            detailKey="status.scannerDetail"
          />
          <StatusCard
            labelKey="status.reading"
            detailKey="status.readingDetail"
          />
          <StatusCard
            labelKey="status.classification"
            detailKey="status.classificationDetail"
          />
          <StatusCard
            labelKey="status.storage"
            detailKey="status.storageDetail"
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
            {checking ? t("dashboard.dbChecking") : t("dashboard.dbCheck")}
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
            {t("dashboard.scanAction")}
          </button>
        </section>

        {/* Milestone note */}
        <p className="mt-8 text-xs text-muted">
          {t("dashboard.milestone")}
        </p>
      </main>

      <CookieBanner />
    </div>
  );
}
