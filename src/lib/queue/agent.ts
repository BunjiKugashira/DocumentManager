import "server-only";

import type { PipelineResult } from "./pipeline";
import { runPipeline } from "./pipeline";

/**
 * Result of processing a document through the agent.
 *
 * @property jobId - The job that was processed.
 * @property ok - Whether the document was processed and handed to output.
 * @property destination - The NAS destination when successful.
 * @property reason - The failure reason when not successful.
 */
export type AgentResult = PipelineResult;

/**
 * Placeholder processing agent (Roadmap B – AIEvaluation).
 *
 * The real pipeline (DocumentPreprocessing → DocumentReading →
 * DocumentClassification, see project-documentation/ai-evaluation.md) is not
 * implemented yet. Until it is, this agent stands in for the "Verarbeitung"
 * stage of the Input → Verarbeitung → Output flow: it drives the job through
 * the processing state machine and forwards the result to the configured NAS
 * output, effectively marking the document as processed.
 *
 * @param jobId - The job to process.
 * @returns The processing result, never throws.
 */
export async function processDocument(jobId: string): Promise<AgentResult> {
    try {
        const result = await runPipeline(jobId);
        return {
            jobId: result.jobId,
            ok: result.ok,
            destination: result.destination,
            reason: result.reason,
        };
    } catch (error) {
        const reason =
            error instanceof Error && error.message.length > 0
                ? error.message
                : "agent-failed";
        return { jobId, ok: false, reason };
    }
}
