import { Queue } from "./queue";
import { getQueueData } from "./queue-action";

/**
 * Renders the queue page: a global overview of all jobs with separate
 * waiting/active/failed counts, job details (stage, status, attempts) and a
 * retry control for failed jobs.
 *
 * @returns The queue page.
 */
export default async function QueuePage() {
    const data = await getQueueData();
    return <Queue data={data} />;
}
