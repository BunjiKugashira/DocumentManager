import { getScanFolderStatus } from "./scan-action";
import { ScanPage } from "./scan-page";

/**
 * Renders the scan page. The initial scan-folder status is fetched on the
 * server and handed to the client presentation, which owns the interactive
 * "ingest now" trigger and the test-document path.
 *
 * @returns The scan page.
 */
export default async function ScanPageRoute() {
    const initialStatus = await getScanFolderStatus();
    return <ScanPage initialStatus={initialStatus} />;
}
