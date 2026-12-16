-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "IngestionSource" AS ENUM ('SCAN', 'UPLOAD', 'CAMERA');

-- CreateEnum
CREATE TYPE "IngestionMode" AS ENUM ('INTERACTIVE', 'HEADLESS', 'BROWSER', 'BATCH');

-- CreateEnum
CREATE TYPE "JobStage" AS ENUM ('PREPROCESSING', 'READING', 'CLASSIFICATION', 'STORING');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('RECEIVED', 'PREPROCESSING', 'WAITING_FOR_READING', 'READING', 'WAITING_FOR_CLASSIFICATION', 'CLASSIFYING', 'READY_FOR_STORAGE', 'NEEDS_REVIEW', 'STORING', 'COMPLETED', 'READY_FOR_DOWNLOAD', 'FAILED');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'NEEDS_REVIEW');

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "source" "IngestionSource" NOT NULL,
    "mode" "IngestionMode" NOT NULL,
    "storageTarget" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pages" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "originalRef" TEXT NOT NULL,
    "processedRef" TEXT,
    "sourcePdf" TEXT,
    "pageNumber" INTEGER,
    "rotation" INTEGER NOT NULL DEFAULT 0,
    "isBlank" BOOLEAN NOT NULL DEFAULT false,
    "qualityFindings" JSONB,
    "transcript" TEXT,
    "documentId" TEXT,
    "documentOrder" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "title" TEXT,
    "sender" TEXT,
    "recipient" TEXT,
    "date" TIMESTAMP(3),
    "type" TEXT,
    "tags" JSONB,
    "summary" TEXT,
    "analysis" JSONB,
    "warnings" JSONB,
    "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "storagePlan" JSONB,
    "storageResult" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "documentId" TEXT,
    "stage" "JobStage" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'RECEIVED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "errorReason" TEXT,
    "dependencyId" TEXT,
    "resumeInfo" JSONB,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pages_sessionId_idx" ON "pages"("sessionId");

-- CreateIndex
CREATE INDEX "pages_documentId_idx" ON "pages"("documentId");

-- CreateIndex
CREATE INDEX "documents_sessionId_idx" ON "documents"("sessionId");

-- CreateIndex
CREATE INDEX "jobs_sessionId_idx" ON "jobs"("sessionId");

-- CreateIndex
CREATE INDEX "jobs_documentId_idx" ON "jobs"("documentId");

-- CreateIndex
CREATE INDEX "jobs_status_idx" ON "jobs"("status");

-- AddForeignKey
ALTER TABLE "pages" ADD CONSTRAINT "pages_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pages" ADD CONSTRAINT "pages_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_dependencyId_fkey" FOREIGN KEY ("dependencyId") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
