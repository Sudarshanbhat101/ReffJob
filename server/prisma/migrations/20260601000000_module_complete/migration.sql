-- Module A completion (profiles, onboarding, outcomes) + Module B (AI CV scorer & interviewer)

-- ── Students ────────────────────────────────────────────────────────────────
ALTER TABLE "students" ADD COLUMN "usn" TEXT;
ALTER TABLE "students" ADD COLUMN "branch" TEXT;
ALTER TABLE "students" ADD COLUMN "batchYear" INTEGER;
ALTER TABLE "students" ADD COLUMN "phone" TEXT;
ALTER TABLE "students" ADD COLUMN "skills" TEXT;
ALTER TABLE "students" ADD COLUMN "linkedinUrl" TEXT;
ALTER TABLE "students" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'signup';
ALTER TABLE "students" ADD COLUMN "isPreapproved" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "students" ADD COLUMN "emailNotifications" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "students" ADD COLUMN "extraInterviews" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX "students_usn_key" ON "students"("usn");

-- ── Alumni ──────────────────────────────────────────────────────────────────
ALTER TABLE "alumni" ADD COLUMN "designation" TEXT;
ALTER TABLE "alumni" ADD COLUMN "batchYear" INTEGER;
ALTER TABLE "alumni" ADD COLUMN "linkedinUrl" TEXT;
ALTER TABLE "alumni" ADD COLUMN "location" TEXT;
ALTER TABLE "alumni" ADD COLUMN "domain" TEXT;
ALTER TABLE "alumni" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'signup';
ALTER TABLE "alumni" ADD COLUMN "isPreapproved" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "alumni" ADD COLUMN "verifiedByAdmin" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "alumni" ADD COLUMN "verifiedAt" TIMESTAMP(3);

-- Alumni that already verified their email before this release keep working.
UPDATE "alumni" SET "verifiedByAdmin" = true, "verifiedAt" = CURRENT_TIMESTAMP WHERE "emailVerified" = true;

-- ── Referral requests ───────────────────────────────────────────────────────
ALTER TABLE "referral_requests" ALTER COLUMN "matchScore" DROP NOT NULL;
ALTER TABLE "referral_requests" ALTER COLUMN "matchScore" DROP DEFAULT;
-- The old value was a hard-coded placeholder (70), not a real score.
UPDATE "referral_requests" SET "matchScore" = NULL WHERE "matchScore" = 70 OR "matchScore" = 0;
ALTER TABLE "referral_requests" ADD COLUMN "matchDetails" JSONB;
ALTER TABLE "referral_requests" ADD COLUMN "outcome" TEXT;
ALTER TABLE "referral_requests" ADD COLUMN "outcomeNote" TEXT;
ALTER TABLE "referral_requests" ADD COLUMN "outcomeAt" TIMESTAMP(3);

-- ── AI: enums & tables ──────────────────────────────────────────────────────
CREATE TYPE "InterviewStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'EXPIRED');

CREATE TABLE "cv_analyses" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "uploadedCvId" TEXT,
    "score" INTEGER NOT NULL,
    "breakdown" JSONB NOT NULL,
    "skills" JSONB NOT NULL,
    "profile" JSONB,
    "strengths" JSONB NOT NULL,
    "issues" JSONB NOT NULL,
    "suggestions" JSONB NOT NULL,
    "aiSuggestions" JSONB,
    "summary" TEXT,
    "engine" TEXT NOT NULL DEFAULT 'rules',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cv_analyses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "interview_sessions" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "cvAnalysisId" TEXT,
    "status" "InterviewStatus" NOT NULL DEFAULT 'ACTIVE',
    "timeLimitSec" INTEGER NOT NULL DEFAULT 1200,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "overallScore" INTEGER,
    "report" JSONB,
    "engine" TEXT NOT NULL DEFAULT 'rules',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "interview_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "interview_turns" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "idx" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "questionId" TEXT,
    "question" TEXT NOT NULL,
    "expectedPoints" JSONB,
    "answer" TEXT,
    "score" DOUBLE PRECISION,
    "feedback" JSONB,
    "answerSeconds" INTEGER,
    "askedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" TIMESTAMP(3),
    CONSTRAINT "interview_turns_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "cv_analyses_studentId_createdAt_idx" ON "cv_analyses"("studentId", "createdAt");
CREATE INDEX "interview_sessions_studentId_status_idx" ON "interview_sessions"("studentId", "status");
CREATE INDEX "interview_turns_sessionId_idx" ON "interview_turns"("sessionId");
CREATE UNIQUE INDEX "interview_turns_sessionId_idx_key" ON "interview_turns"("sessionId", "idx");

ALTER TABLE "cv_analyses" ADD CONSTRAINT "cv_analyses_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cv_analyses" ADD CONSTRAINT "cv_analyses_uploadedCvId_fkey" FOREIGN KEY ("uploadedCvId") REFERENCES "uploaded_cvs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_cvAnalysisId_fkey" FOREIGN KEY ("cvAnalysisId") REFERENCES "cv_analyses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "interview_turns" ADD CONSTRAINT "interview_turns_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "interview_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
