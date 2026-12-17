-- Multi-user authentication & per-account profile/data isolation

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

ALTER TABLE "Session"
  ADD CONSTRAINT "Session_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add nullable userId columns first so existing single-user data can be backfilled safely
ALTER TABLE "StudentProfile" ADD COLUMN "userId" TEXT;
ALTER TABLE "JobPosting" ADD COLUMN "userId" TEXT;
ALTER TABLE "MatchAssessment" ADD COLUMN "userId" TEXT;
ALTER TABLE "SavedJob" ADD COLUMN "userId" TEXT;
ALTER TABLE "Milestone" ADD COLUMN "userId" TEXT;
ALTER TABLE "GrowthRecord" ADD COLUMN "userId" TEXT;
ALTER TABLE "ProgressRecord" ADD COLUMN "userId" TEXT;
ALTER TABLE "JobApplication" ADD COLUMN "userId" TEXT;

-- Backfill any pre-existing single-user rows into a legacy placeholder account (sample jobs remain userId = NULL)
DO $$
DECLARE
  has_legacy_data BOOLEAN;
BEGIN
  SELECT (
    EXISTS (SELECT 1 FROM "StudentProfile")
    OR EXISTS (SELECT 1 FROM "JobPosting" WHERE "sample" = false)
    OR EXISTS (SELECT 1 FROM "MatchAssessment")
    OR EXISTS (SELECT 1 FROM "SavedJob")
    OR EXISTS (SELECT 1 FROM "Milestone")
    OR EXISTS (SELECT 1 FROM "GrowthRecord")
    OR EXISTS (SELECT 1 FROM "ProgressRecord")
    OR EXISTS (SELECT 1 FROM "JobApplication")
  ) INTO has_legacy_data;

  IF has_legacy_data THEN
    INSERT INTO "User" ("id", "email", "name", "passwordHash", "createdAt", "updatedAt")
    VALUES ('legacy-student', 'legacy@michii.local', 'Hồ sơ cũ', 'disabled', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT ("id") DO NOTHING;

    UPDATE "StudentProfile" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
    UPDATE "JobPosting" SET "userId" = 'legacy-student' WHERE "userId" IS NULL AND "sample" = false;
    UPDATE "MatchAssessment" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
    UPDATE "SavedJob" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
    UPDATE "Milestone" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
    UPDATE "GrowthRecord" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
    UPDATE "ProgressRecord" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
    UPDATE "JobApplication" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
  END IF;
END $$;

-- Enforce NOT NULL on user-owned tables
ALTER TABLE "StudentProfile" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "MatchAssessment" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "SavedJob" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "Milestone" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "GrowthRecord" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "ProgressRecord" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "JobApplication" ALTER COLUMN "userId" SET NOT NULL;

-- Update CvSnapshot & ProgressRecord FK cascade rules
ALTER TABLE "CvSnapshot" DROP CONSTRAINT IF EXISTS "CvSnapshot_profileId_fkey";
ALTER TABLE "CvSnapshot"
  ADD CONSTRAINT "CvSnapshot_profileId_fkey"
  FOREIGN KEY ("profileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProgressRecord" DROP CONSTRAINT IF EXISTS "ProgressRecord_profileId_fkey";
ALTER TABLE "ProgressRecord"
  ADD CONSTRAINT "ProgressRecord_profileId_fkey"
  FOREIGN KEY ("profileId") REFERENCES "StudentProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Update primary keys, unique constraints, and indexes for multi-user scoping
CREATE UNIQUE INDEX "StudentProfile_userId_key" ON "StudentProfile"("userId");
CREATE INDEX "JobPosting_userId_sample_idx" ON "JobPosting"("userId", "sample");

DROP INDEX IF EXISTS "MatchAssessment_jobId_createdAt_idx";
CREATE INDEX "MatchAssessment_userId_jobId_createdAt_idx" ON "MatchAssessment"("userId", "jobId", "createdAt");

ALTER TABLE "SavedJob" DROP CONSTRAINT "SavedJob_pkey";
ALTER TABLE "SavedJob" ADD CONSTRAINT "SavedJob_pkey" PRIMARY KEY ("userId", "jobId");
CREATE INDEX "SavedJob_jobId_idx" ON "SavedJob"("jobId");

CREATE INDEX "Milestone_userId_createdAt_idx" ON "Milestone"("userId", "createdAt");

DROP INDEX IF EXISTS "GrowthRecord_achievedOn_idx";
CREATE INDEX "GrowthRecord_userId_achievedOn_idx" ON "GrowthRecord"("userId", "achievedOn");

CREATE INDEX "ProgressRecord_userId_createdAt_idx" ON "ProgressRecord"("userId", "createdAt");

DROP INDEX IF EXISTS "JobApplication_jobId_key";
DROP INDEX IF EXISTS "JobApplication_status_updatedAt_idx";
CREATE UNIQUE INDEX "JobApplication_userId_jobId_key" ON "JobApplication"("userId", "jobId");
CREATE INDEX "JobApplication_userId_status_updatedAt_idx" ON "JobApplication"("userId", "status", "updatedAt");

-- Add User foreign keys
ALTER TABLE "StudentProfile"
  ADD CONSTRAINT "StudentProfile_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "JobPosting"
  ADD CONSTRAINT "JobPosting_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MatchAssessment"
  ADD CONSTRAINT "MatchAssessment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SavedJob"
  ADD CONSTRAINT "SavedJob_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Milestone"
  ADD CONSTRAINT "Milestone_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GrowthRecord"
  ADD CONSTRAINT "GrowthRecord_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProgressRecord"
  ADD CONSTRAINT "ProgressRecord_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "JobApplication"
  ADD CONSTRAINT "JobApplication_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
