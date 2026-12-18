"use client";

import { useState } from "react";

import { useTranslation } from "@/components/ui-provider";
import { scanResponseSchema } from "@/lib/scan-response";

import { createTestDocument } from "./scan-action";

/** The outcome state of the test-document affordance. */
type CreateState = "idle" | "working" | "ok" | "error";

/**
 * Renders the test-document card: an optional title input and a button that
 * creates a synthetic document, drives it through the placeholder processing
 * agent, and reports the outcome for practical verification.
 *
 * @returns The test-document card.
 */
export function TestDocumentCard() {
    const t = useTranslation();
    const [title, setTitle] = useState("");
    const [state, setState] = useState<CreateState>("idle");

    async function handleCreate() {
        if (state === "working") return;
        setState("working");
        const trimmed = title.trim();
        const response = await createTestDocument(
            trimmed.length > 0 ? trimmed : "Test-Dokument",
        );
        const parsed = scanResponseSchema.safeParse(response);
        setState(parsed.success && parsed.data.status === "ok" ? "ok" : "error");
    }

    return (
        <div className="mt-6 rounded-lg border p-4">
            <label className="block text-sm font-medium" htmlFor="title">
                {t("scan.titleLabel")}
            </label>
            <input
                id="title"
                className="mt-2 w-full rounded border px-3 py-2 text-sm"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("scan.titlePlaceholder")}
            />
            <button
                className="mt-3 rounded bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                disabled={state === "working"}
                onClick={handleCreate}
            >
                {state === "working"
                    ? t("scan.creating")
                    : t("scan.create")}
            </button>

            {state === "ok" && (
                <p className="mt-3 text-sm text-green-600">{t("scan.ok")}</p>
            )}
            {state === "error" && (
                <p className="mt-3 text-sm text-red-600">{t("scan.fail")}</p>
            )}
        </div>
    );
}
