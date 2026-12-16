"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useTranslation } from "@/components/ui-provider";
import { retryResultSchema } from "@/lib/retry-response";

import { retryFailedJob } from "./queue-action";

/**
 * Renders a retry button for a single failed queue job. After a successful
 * retry the page is refreshed so the new job state is shown.
 *
 * @param jobId - The id of the failed job to retry.
 * @returns The retry button.
 */
export function RetryButton({ jobId }: { jobId: string }) {
    const router = useRouter();
    const t = useTranslation();
    const [state, setState] = useState<"idle" | "working" | "ok" | "error">(
        "idle",
    );

    async function handleRetry() {
        if (state === "working") return;
        setState("working");
        const response = await retryFailedJob(jobId);
        const parsed = retryResultSchema.safeParse(response);
        const success = parsed.success && parsed.data.status === "ok";
        setState(success ? "ok" : "error");
        if (success) router.refresh();
    }

    return (
        <div className="flex items-center gap-2">
            <button
                className="rounded border px-3 py-1 text-xs font-medium disabled:opacity-50"
                disabled={state === "working"}
                onClick={handleRetry}
            >
                {state === "working" ? t("queue.retrying") : t("queue.retry")}
            </button>
            {state === "ok" && (
                <span className="text-xs text-green-600">{t("queue.retryOk")}</span>
            )}
            {state === "error" && (
                <span className="text-xs text-red-600">{t("queue.retryFail")}</span>
            )}
        </div>
    );
}
