-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('student', 'alumni', 'admin');
CREATE TYPE "WorkflowState" AS ENUM ('CREATED', 'SUBMITTED', 'UNDER_REVIEW', 'ALUMNI_ASSIGNED', 'REVIEWING', 'REFERRED', 'REJECTED', 'FEEDBACK_GIVEN');
CREATE TYPE "OtpPurpose" AS ENUM ('student_signup', 'student_login', 'alumni_signup', 'alumni_login');

-- CreateTable
CREATE TABLE "students" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "college" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "alumni" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "acceptingRefs" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "alumni_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "referral_requests" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "assignedAlumniId" TEXT,
    "jobUrl" TEXT NOT NULL,
    "normalizedJobUrl" TEXT,
    "jobSource" TEXT NOT NULL DEFAULT 'manual',
    "jobCompany" TEXT NOT NULL,
    "jobTitle" TEXT NOT NULL,
    "jobLocation" TEXT,
    "jobDescription" TEXT,
    "resumeLink" TEXT,
    "uploadedCvId" TEXT,
    "message" TEXT,
    "matchScore" INTEGER NOT NULL DEFAULT 0,
    "feedback" TEXT,
    "currentState" "WorkflowState" NOT NULL DEFAULT 'CREATED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "referral_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workflow_states" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "fromState" "WorkflowState",
    "toState" "WorkflowState" NOT NULL,
    "actorType" TEXT NOT NULL,
    "actorId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "workflow_states_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "job_links" (
    "id" TEXT NOT NULL,
    "alumniId" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "location" TEXT,
    "type" TEXT,
    "skills" TEXT,
    "experience" TEXT,
    "url" TEXT,
    "normalizedUrl" TEXT,
    "source" TEXT NOT NULL DEFAULT 'custom',
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "job_links_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "uploaded_cvs" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "uploaded_cvs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "b2b_leads" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "college" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "b2b_leads_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "otp_sessions" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "otp_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "system_config" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "system_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "students_email_key" ON "students"("email");
CREATE UNIQUE INDEX "alumni_email_key" ON "alumni"("email");
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");
CREATE UNIQUE INDEX "system_config_key_key" ON "system_config"("key");

-- AddForeignKey
ALTER TABLE "referral_requests" ADD CONSTRAINT "referral_requests_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "referral_requests" ADD CONSTRAINT "referral_requests_assignedAlumniId_fkey" FOREIGN KEY ("assignedAlumniId") REFERENCES "alumni"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "referral_requests" ADD CONSTRAINT "referral_requests_uploadedCvId_fkey" FOREIGN KEY ("uploadedCvId") REFERENCES "uploaded_cvs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "workflow_states" ADD CONSTRAINT "workflow_states_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "referral_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "job_links" ADD CONSTRAINT "job_links_alumniId_fkey" FOREIGN KEY ("alumniId") REFERENCES "alumni"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "uploaded_cvs" ADD CONSTRAINT "uploaded_cvs_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
