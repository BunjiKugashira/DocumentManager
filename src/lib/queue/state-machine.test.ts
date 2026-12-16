import { describe, expect, it } from "vitest";

import {
    allowedNext,
    canTransition,
    isTerminal,
    nextStatusForStage,
} from "./state-machine";

describe("canTransition", () => {
    it("allows the happy path through every stage", () => {
        const happyPath: [string, string][] = [
            ["RECEIVED", "PREPROCESSING"],
            ["PREPROCESSING", "WAITING_FOR_READING"],
            ["WAITING_FOR_READING", "READING"],
            ["READING", "WAITING_FOR_CLASSIFICATION"],
            ["WAITING_FOR_CLASSIFICATION", "CLASSIFYING"],
            ["CLASSIFYING", "READY_FOR_STORAGE"],
            ["READY_FOR_STORAGE", "STORING"],
            ["STORING", "COMPLETED"],
        ];
        for (const [from, to] of happyPath) {
            expect(canTransition(from as never, to as never)).toBe(true);
        }
    });

    it("allows any non-terminal status to transition to FAILED", () => {
        const nonTerminal = [
            "RECEIVED",
            "PREPROCESSING",
            "WAITING_FOR_READING",
            "READING",
            "WAITING_FOR_CLASSIFICATION",
            "CLASSIFYING",
            "READY_FOR_STORAGE",
            "NEEDS_REVIEW",
            "STORING",
        ];
        for (const from of nonTerminal) {
            expect(canTransition(from as never, "FAILED")).toBe(true);
        }
    });

    it("allows retry from FAILED back to any active stage", () => {
        const retryTargets = [
            "RECEIVED",
            "PREPROCESSING",
            "WAITING_FOR_READING",
            "READING",
            "WAITING_FOR_CLASSIFICATION",
            "CLASSIFYING",
            "READY_FOR_STORAGE",
            "NEEDS_REVIEW",
            "STORING",
        ];
        for (const to of retryTargets) {
            expect(canTransition("FAILED", to as never)).toBe(true);
        }
    });

    it("disallows transitions from terminal statuses", () => {
        expect(canTransition("COMPLETED", "FAILED")).toBe(false);
        expect(canTransition("READY_FOR_DOWNLOAD", "STORING")).toBe(false);
        expect(canTransition("COMPLETED", "PREPROCESSING")).toBe(false);
    });

    it("disallows skipping stages", () => {
        expect(canTransition("RECEIVED", "READING")).toBe(false);
        expect(canTransition("RECEIVED", "COMPLETED")).toBe(false);
        expect(canTransition("PREPROCESSING", "STORING")).toBe(false);
    });

    it("allows CLASSIFYING to NEEDS_REVIEW for manual review", () => {
        expect(canTransition("CLASSIFYING", "NEEDS_REVIEW")).toBe(true);
    });

    it("allows NEEDS_REVIEW to STORING after approval", () => {
        expect(canTransition("NEEDS_REVIEW", "STORING")).toBe(true);
    });

    it("allows STORING to READY_FOR_DOWNLOAD for browser mode", () => {
        expect(canTransition("STORING", "READY_FOR_DOWNLOAD")).toBe(true);
    });
});

describe("allowedNext", () => {
    it("returns all possible next statuses for RECEIVED", () => {
        expect(allowedNext("RECEIVED")).toContain("PREPROCESSING");
        expect(allowedNext("RECEIVED")).toContain("FAILED");
        expect(allowedNext("RECEIVED")).toHaveLength(2);
    });

    it("returns empty array for terminal statuses", () => {
        expect(allowedNext("COMPLETED")).toHaveLength(0);
        expect(allowedNext("READY_FOR_DOWNLOAD")).toHaveLength(0);
    });

    it("returns multiple options for CLASSIFYING", () => {
        const next = allowedNext("CLASSIFYING");
        expect(next).toContain("READY_FOR_STORAGE");
        expect(next).toContain("NEEDS_REVIEW");
        expect(next).toContain("FAILED");
    });
});

describe("isTerminal", () => {
    it("identifies COMPLETED and READY_FOR_DOWNLOAD as terminal", () => {
        expect(isTerminal("COMPLETED")).toBe(true);
        expect(isTerminal("READY_FOR_DOWNLOAD")).toBe(true);
    });

    it("identifies FAILED as non-terminal (retry possible)", () => {
        expect(isTerminal("FAILED")).toBe(false);
    });

    it("identifies active statuses as non-terminal", () => {
        expect(isTerminal("RECEIVED")).toBe(false);
        expect(isTerminal("READING")).toBe(false);
        expect(isTerminal("STORING")).toBe(false);
    });
});

describe("nextStatusForStage", () => {
    it("returns the correct next status on success", () => {
        expect(nextStatusForStage("PREPROCESSING", true)).toBe(
            "WAITING_FOR_READING",
        );
        expect(nextStatusForStage("READING", true)).toBe(
            "WAITING_FOR_CLASSIFICATION",
        );
        expect(nextStatusForStage("CLASSIFICATION", true)).toBe(
            "READY_FOR_STORAGE",
        );
        expect(nextStatusForStage("STORING", true)).toBe("COMPLETED");
    });

    it("returns FAILED on failure for any stage", () => {
        expect(nextStatusForStage("PREPROCESSING", false)).toBe("FAILED");
        expect(nextStatusForStage("READING", false)).toBe("FAILED");
        expect(nextStatusForStage("CLASSIFICATION", false)).toBe("FAILED");
        expect(nextStatusForStage("STORING", false)).toBe("FAILED");
    });
});
