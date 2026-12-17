import "server-only";

/**
 * Next.js instrumentation entry point. It is invoked once when the server
 * boots in both development and production, letting the application start
 * background work that must not depend on an open browser or a request
 * (Roadmap Point 4: *Scan-Server-Betrieb dauerhaft und stabil*).
 *
 * The persistent scan-folder watcher is started here. The watcher is
 * idempotent and already guards against concurrent intake passes, so a
 * duplicated call (e.g., during development hot reload) is safe.
 *
 * The watcher (and the intake pipeline it loads) is node-only. It is
 * therefore imported dynamically, and only in the nodejs runtime, so the
 * edge-runtime instrumentation bundle does not pull in `node:fs`/`node:crypto`.
 */
export async function register(): Promise<void> {
    // Skip any non-node runtime (edge) so we never touch the filesystem there.
    if (process.env.NEXT_RUNTIME !== "nodejs") {
        return;
    }

    try {
        const { startWatcher } = await import("@/lib/scan-intake/watcher");
        await startWatcher();
    } catch {
        // A failure to start the watcher (e.g., scan directory not yet
        // mounted) must never prevent the server from booting. The watcher
        // stays off and can be (re)armed by a manual intake pass later.
    }
}
