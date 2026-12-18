import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const startWatcherMock = vi.fn().mockResolvedValue(undefined);

vi.mock("@/lib/scan-intake/watcher", () => ({
    startWatcher: startWatcherMock,
}));

/**
 * Loads a fresh copy of the instrumentation module so each test observes
 * the current runtime flag in isolation.
 */
async function loadRegister(): Promise<() => Promise<void>> {
    vi.resetModules();
    const mod = await import("./instrumentation");
    return mod.register;
}

describe("instrumentation register", () => {
    afterEach(() => {
        vi.clearAllMocks();
        delete process.env.NEXT_RUNTIME;
    });

    it("starts the watcher in the nodejs runtime", async () => {
        process.env.NEXT_RUNTIME = "nodejs";

        const register = await loadRegister();
        await register();

        expect(startWatcherMock).toHaveBeenCalledTimes(1);
    });

    it("does not start the watcher in the edge runtime", async () => {
        process.env.NEXT_RUNTIME = "edge";

        const register = await loadRegister();
        await register();

        expect(startWatcherMock).not.toHaveBeenCalled();
    });

    it("does not start the watcher when the runtime is unknown", async () => {
        const register = await loadRegister();
        await register();

        expect(startWatcherMock).not.toHaveBeenCalled();
    });

    it("swallows watcher failures so the server can still boot", async () => {
        process.env.NEXT_RUNTIME = "nodejs";
        startWatcherMock.mockRejectedValueOnce(new Error("boom"));

        const register = await loadRegister();

        await expect(register()).resolves.toBeUndefined();
    });
});
