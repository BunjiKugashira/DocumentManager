"use client";

import { useState } from "react";
import { z } from "zod";

import { Nav } from "@/components/nav";
import { useTranslation } from "@/components/ui-provider";
import {
    ingestNowResponseSchema,
    scanFolderStatusResponseSchema,
} from "@/lib/scan-response";

import { getScanFolderStatus, ingestNow } from "./scan-action";
import { TestDocumentCard } from "./test-document-card";

/** A validated scan-folder status snapshot for the page. */
type ScanFolderStatus = z.infer<typeof scanFolderStatusResponseSchema>;

/** The watcher portion of a successful scan-folder status snapshot. */
type WatcherSnapshot = Extract<ScanFolderStatus, { status: "ok" }>["watcher"];

/** The outcome state of the "ingest now" affordance. */
type IngestState = "idle" | "working" | "ok" | "fail";

/**
 * Renders the scan page: the persistent scan folder (with its watcher state
 * and a manual "ingest now" trigger) plus a test-document card for practical
 * verification.
 *
 * @param props - The page inputs.
 * @param props.initialStatus - The scan-folder status fetched on the server.
 * @returns The scan page presentation.
 */
export function ScanPage({
    initialStatus,
}: {
    initialStatus: ScanFolderStatus;
}) {
    const t = useTranslation();
    const [status, setStatus] = useState<ScanFolderStatus>(initialStatus);
    const [ingest, setIngest] = useState<IngestState>("idle");
    const [ingestReason, setIngestReason] = useState<string | null>(null);

    async function refreshStatus() {
        const response = await getScanFolderStatus();
        const parsed = scanFolderStatusResponseSchema.safeParse(response);
        if (parsed.success) {
            setStatus(parsed.data);
        }
    }

    async function handleIngestNow() {
        if (ingest === "working") return;
        setIngest("working");
        setIngestReason(null);
        const response = await ingestNow();
        const parsed = ingestNowResponseSchema.safeParse(response);
        if (parsed.success && parsed.data.status === "ok" && parsed.data.ok) {
            setIngest("ok");
        } else {
            setIngest("fail");
            if (parsed.success && parsed.data.reason) {
                setIngestReason(parsed.data.reason);
            }
        }
        await refreshStatus();
    }

    function watcherLine(watcher: WatcherSnapshot) {
        if (watcher.lastIngestOk === null) {
            return t("scan.folder.lastNone");
        }
        return watcher.lastIngestOk
            ? t("scan.folder.lastOk")
            : t("scan.folder.lastFail");
    }

    const folder = status.status === "ok" ? status : null;

    return (
        <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
                <h1 className="text-2xl font-bold sm:text-3xl">
                    {t("nav.scan")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("scan.lead")}</p>

                {/* Scan folder status */}
                <section className="mt-6 rounded-lg border p-4">
                    <h2 className="text-lg font-semibold">
                        {t("scan.folder.title")}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        {t("scan.folder.lead")}
                    </p>

                    {folder ? (
                        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                            <span>
                                <span className="font-medium">
                                    {t("scan.folder.pending")}:
                                </span>{" "}
                                {folder.pendingCount}
                            </span>
                            <span>
                                {folder.watcher.running
                                    ? t("scan.folder.watcherRunning")
                                    : t("scan.folder.watcherStopped")}
                            </span>
                            <span>{watcherLine(folder.watcher)}</span>
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-muted">
                            {t("scan.folder.loading")}
                        </p>
                    )}

                    <button
                        className="mt-4 rounded bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                        disabled={ingest === "working"}
                        onClick={handleIngestNow}
                    >
                        {ingest === "working"
                            ? t("scan.ingesting")
                            : t("scan.ingestNow")}
                    </button>

                    {ingest === "ok" && (
                        <p className="mt-3 text-sm text-green-600">
                            {t("scan.ingestOk")}
                        </p>
                    )}
                    {ingest === "fail" && (
                        <p className="mt-3 text-sm text-red-600">
                            {t("scan.ingestFail")}
                            {ingestReason ? ` (${ingestReason})` : ""}
                        </p>
                    )}
                </section>

                {/* Test document path */}
                <TestDocumentCard />
            </main>
        </div>
    );
}
