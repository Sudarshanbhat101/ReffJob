-- Add password auth fields and review notes
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "passwordUpdatedAt" TIMESTAMP(3);

ALTER TABLE "alumni" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT;
ALTER TABLE "alumni" ADD COLUMN IF NOT EXISTS "passwordUpdatedAt" TIMESTAMP(3);

ALTER TABLE "referral_requests" ADD COLUMN IF NOT EXISTS "studentNote" TEXT;
ALTER TABLE "referral_requests" ADD COLUMN IF NOT EXISTS "reviewComment" TEXT;

-- Extend OTP purpose enum for password reset/change password flows
DO $$ BEGIN
  ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'student_password_reset';
  ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'student_change_password';
  ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'alumni_password_reset';
  ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'alumni_change_password';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

