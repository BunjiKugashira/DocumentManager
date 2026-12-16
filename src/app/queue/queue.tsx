"use client";

import { Nav } from "@/components/nav";
import { useTranslation } from "@/components/ui-provider";
import type { JobStatus } from "@/generated/prisma/enums";

import type { QueueData } from "./queue-action";
import { RetryButton } from "./retry-button";

/** Maps a job status to its translation key. */
function statusKey(status: JobStatus): string {
    return `status.job.${status.toLowerCase()}`;
}

/**
 * Renders the queue presentation: header, count summary and job list with
 * retry controls for failed jobs.
 *
 * @param data - The queue data to render.
 * @returns The queue presentation.
 */
export function Queue({ data }: { data: QueueData }) {
    const t = useTranslation();

    return (
        <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
                <h1 className="text-2xl font-bold sm:text-3xl">{t("nav.queue")}</h1>
                <p className="mt-2 text-sm text-muted">{t("queue.lead")}</p>

                <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg border p-3">
                        <div className="text-2xl font-bold">{data.waitingCount}</div>
                        <div className="text-xs text-muted">{t("queue.waiting")}</div>
                    </div>
                    <div className="rounded-lg border p-3">
                        <div className="text-2xl font-bold">{data.activeCount}</div>
                        <div className="text-xs text-muted">{t("queue.active")}</div>
                    </div>
                    <div className="rounded-lg border p-3">
                        <div className="text-2xl font-bold">{data.failedCount}</div>
                        <div className="text-xs text-muted">{t("queue.failed")}</div>
                    </div>
                </div>

                {data.jobs.length === 0 ? (
                    <p className="mt-6 text-sm text-muted">{t("queue.empty")}</p>
                ) : (
                    <ul className="mt-6 space-y-3">
                        {data.jobs.map((job) => (
                            <li key={job.id} className="rounded-lg border p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">
                                        {t(statusKey(job.status))}
                                    </span>
                                    <span className="text-xs text-muted">
                                        {t("queue.stage")}: {job.stage}
                                    </span>
                                </div>
                                <div className="mt-1 text-xs text-muted">
                                    {t("queue.attempts")}: {job.attempts}
                                </div>
                                {job.status === "FAILED" && job.errorReason && (
                                    <p className="mt-2 text-xs text-red-600">
                                        {job.errorReason}
                                    </p>
                                )}
                                {job.status === "FAILED" && (
                                    <div className="mt-3">
                                        <RetryButton jobId={job.id} />
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </main>
        </div>
    );
}
