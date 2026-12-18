// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UIProvider } from "@/components/ui-provider";

import {
    createTestDocument,
    getScanFolderStatus,
    ingestNow,
} from "./scan-action";
import { ScanPage } from "./scan-page";

const idleWatcher = {
    lastIngestAt: null,
    lastIngestOk: null,
    lastIngestReason: null,
    processedCount: 0,
    running: true,
};

vi.mock("./scan-action", () => ({
    createTestDocument: vi.fn(),
    getScanFolderStatus: vi.fn(),
    ingestNow: vi.fn(),
}));

function renderWithProvider(ui: React.ReactElement) {
    return render(<UIProvider>{ui}</UIProvider>);
}

describe("scan page", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        (getScanFolderStatus as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
            pendingCount: 0,
            status: "ok",
            watcher: idleWatcher,
        });
        (ingestNow as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
            ok: true,
            reason: null,
            status: "ok",
        });
        (createTestDocument as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
            status: "ok",
            jobId: "job-1",
            sessionId: "session-1",
        });
    });

    afterEach(() => {
        cleanup();
    });

    it("renders the scan heading and scan folder section", () => {
        renderWithProvider(
            <ScanPage
                initialStatus={{
                    pendingCount: 0,
                    status: "ok",
                    watcher: idleWatcher,
                }}
            />,
        );
        expect(
            screen.getByRole("heading", { name: "Scan", level: 1 }),
        ).toBeTruthy();
        expect(
            screen.getByRole("heading", { name: "Scan folder", level: 2 }),
        ).toBeTruthy();
    });

    it("shows the pending count from the initial status", () => {
        renderWithProvider(
            <ScanPage
                initialStatus={{
                    pendingCount: 3,
                    status: "ok",
                    watcher: idleWatcher,
                }}
            />,
        );
        const section = screen
            .getByRole("heading", { name: "Scan folder", level: 2 })
            .closest("section")!;
        expect(section.textContent).toMatch(/Pending:\s*3/);
    });

    it("reports the watcher as active when running", () => {
        renderWithProvider(
            <ScanPage
                initialStatus={{
                    pendingCount: 0,
                    status: "ok",
                    watcher: idleWatcher,
                }}
            />,
        );
        const section = screen
            .getByRole("heading", { name: "Scan folder", level: 2 })
            .closest("section")!;
        expect(section.textContent).toContain("Watcher active");
    });

    it("calls ingestNow and reports success", async () => {
        renderWithProvider(
            <ScanPage
                initialStatus={{
                    pendingCount: 0,
                    status: "ok",
                    watcher: idleWatcher,
                }}
            />,
        );
        const section = screen
            .getByRole("heading", { name: "Scan folder", level: 2 })
            .closest("section")!;
        const button = within(section).getByRole("button", {
            name: "Ingest now",
        });
        fireEvent.click(button);
        await vi.waitFor(() => {
            expect(section.textContent).toContain("Scan folder processed.");
        });
        expect(ingestNow).toHaveBeenCalled();
    });

    it("reports the failure reason when ingest fails", async () => {
        (ingestNow as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
            ok: false,
            reason: "NAS unreachable",
            status: "ok",
        });

        renderWithProvider(
            <ScanPage
                initialStatus={{
                    pendingCount: 0,
                    status: "ok",
                    watcher: idleWatcher,
                }}
            />,
        );
        const section = screen
            .getByRole("heading", { name: "Scan folder", level: 2 })
            .closest("section")!;
        const button = within(section).getByRole("button", {
            name: "Ingest now",
        });
        fireEvent.click(button);
        await vi.waitFor(() => {
            expect(section.textContent).toContain(
                "The document stays in the scan folder",
            );
        });
        expect(section.textContent).toContain("NAS unreachable");
    });

    it("keeps the test document path available", () => {
        renderWithProvider(
            <ScanPage
                initialStatus={{
                    pendingCount: 0,
                    status: "ok",
                    watcher: idleWatcher,
                }}
            />,
        );
        expect(
            screen.getByRole("button", { name: "Create test document" }),
        ).toBeTruthy();
    });
});
