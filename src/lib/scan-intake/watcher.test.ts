import { beforeEach, describe, expect, it, vi } from "vitest";

const watch = vi.fn();
const ingestAll = vi.fn();
const listPendingFiles = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("node:fs", () => ({
    watch: (...args: unknown[]) => watch(...args),
}));

vi.mock("./intake", () => ({
    ingestAll: (...args: unknown[]) => ingestAll(...args),
    listPendingFiles: (...args: unknown[]) => listPendingFiles(...args),
}));

import {
    getPendingCount,
    getWatcherState,
    startWatcher,
    stopWatcher,
    triggerIntake,
} from "./watcher";

const fakeWatcher = {
    close: vi.fn(),
    on: vi.fn(),
    unref: vi.fn(),
};

function lastWatchCallback() {
    const calls = watch.mock.calls;
    return calls[calls.length - 1][2];
}

beforeEach(async () => {
    vi.clearAllMocks();
    // Reset the watcher's internal state by stopping any previous instance.
    stopWatcher();
    watch.mockReturnValue(fakeWatcher);
    ingestAll.mockResolvedValue([]);
    listPendingFiles.mockResolvedValue([]);
});

describe("watcher.startWatcher", () => {
    it("performs an initial intake pass on startup", async () => {
        await startWatcher();

        expect(ingestAll).toHaveBeenCalled();
    });

    it("marks itself as running when the watch succeeds", async () => {
        await startWatcher();

        const state = getWatcherState();
        expect(state.running).toBe(true);
    });

    it("is idempotent: a second call does not start another watch", async () => {
        await startWatcher();
        await startWatcher();

        expect(watch).toHaveBeenCalledTimes(1);
    });

    it("stays off when the scan directory cannot be watched", async () => {
        watch.mockImplementation(() => {
            throw new Error("ENOENT");
        });

        await startWatcher();

        expect(getWatcherState().running).toBe(false);
    });
});

describe("watcher event handling", () => {
    it("debounces rapid events into a single intake pass", async () => {
        vi.useFakeTimers();
        try {
            await startWatcher();
            ingestAll.mockClear();

            const callback = lastWatchCallback();
            callback("rename", "a.pdf");
            callback("rename", "b.pdf");

            await vi.advanceTimersByTimeAsync(400);
            expect(ingestAll).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(200);
            expect(ingestAll).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });

    it("ignores hidden files", async () => {
        vi.useFakeTimers();
        try {
            await startWatcher();
            ingestAll.mockClear();

            const callback = lastWatchCallback();
            callback("rename", ".hidden");

            await vi.advanceTimersByTimeAsync(600);
            expect(ingestAll).not.toHaveBeenCalled();
        } finally {
            vi.useRealTimers();
        }
    });

    it("records the result of an intake pass in the state", async () => {
        await startWatcher();
        ingestAll.mockClear();
        ingestAll.mockResolvedValue([{ fileName: "a.pdf", ok: true }]);

        vi.useFakeTimers();
        try {
            const callback = lastWatchCallback();
            callback("rename", "a.pdf");
            await vi.advanceTimersByTimeAsync(600);
        } finally {
            vi.useRealTimers();
        }

        const state = getWatcherState();
        expect(state.lastIngestOk).toBe(true);
        expect(state.processedCount).toBeGreaterThanOrEqual(1);
    });
});

describe("watcher.stopWatcher", () => {
    it("closes the watcher and marks it as stopped", async () => {
        await startWatcher();

        stopWatcher();

        expect(fakeWatcher.close).toHaveBeenCalled();
        expect(getWatcherState().running).toBe(false);
    });
});

describe("watcher.getPendingCount", () => {
    it("returns the number of pending files", async () => {
        listPendingFiles.mockResolvedValue(["a.pdf", "b.pdf"]);

        const count = await getPendingCount();
        expect(count).toBe(2);
    });
});

describe("watcher.triggerIntake", () => {
    it("runs an intake pass and records the result", async () => {
        listPendingFiles.mockResolvedValue(["a.bin"]);
        ingestAll.mockResolvedValue([{ fileName: "a.bin", ok: true }]);

        const state = await triggerIntake();

        expect(ingestAll).toHaveBeenCalledTimes(1);
        expect(state.lastIngestOk).toBe(true);
    });

    it("records a failure reason when ingestion fails", async () => {
        ingestAll.mockResolvedValue([
            { fileName: "a.bin", ok: false, reason: "NAS unreachable" },
        ]);

        const state = await triggerIntake();

        expect(state.lastIngestOk).toBe(false);
        expect(state.lastIngestReason).toBe("NAS unreachable");
    });
});
