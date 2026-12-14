-- Unified Phase 2 schema (merges Team A architecture with Team B domain features, without A/B isolation flags)

ALTER TABLE "StudentProfile"
  ADD COLUMN IF NOT EXISTS "classSchedule" JSONB NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS "BaselineProfile" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "major" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "skills" JSONB NOT NULL,
    "experience" TEXT NOT NULL,
    "months" INTEGER,
    "projects" TEXT NOT NULL,
    "availability" JSONB NOT NULL DEFAULT '[]',
    "classSchedule" JSONB NOT NULL DEFAULT '[]',
    "weeklySessions" INTEGER,
    "hasCv" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BaselineProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BaselineProfile_profileId_key" ON "BaselineProfile"("profileId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BaselineProfile_profileId_fkey'
  ) THEN
    ALTER TABLE "BaselineProfile"
      ADD CONSTRAINT "BaselineProfile_profileId_fkey"
      FOREIGN KEY ("profileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "JobPosting"
  ADD COLUMN IF NOT EXISTS "sessionsPerWeek" INTEGER,
  ADD COLUMN IF NOT EXISTS "sourceUrl" TEXT;

DROP INDEX IF EXISTS "MatchAssessment_jobId_jobRevision_profileRevision_key";
ALTER TABLE "MatchAssessment"
  ADD COLUMN IF NOT EXISTS "scheduleReport" JSONB,
  ADD COLUMN IF NOT EXISTS "note" TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS "MatchAssessment_jobId_createdAt_idx" ON "MatchAssessment"("jobId", "createdAt");

ALTER TABLE "Milestone"
  ADD COLUMN IF NOT EXISTS "rationale" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "targetSkill" TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "GrowthRecord" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "knowledge" TEXT NOT NULL,
    "skillsGained" JSONB NOT NULL DEFAULT '[]',
    "experienceGained" TEXT NOT NULL DEFAULT '',
    "projectsGained" TEXT NOT NULL DEFAULT '',
    "evidenceUrl" TEXT,
    "achievedOn" TEXT NOT NULL,
    "milestoneId" TEXT,
    "jobId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrowthRecord_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "GrowthRecord_achievedOn_idx" ON "GrowthRecord"("achievedOn");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'GrowthRecord_milestoneId_fkey'
  ) THEN
    ALTER TABLE "GrowthRecord"
      ADD CONSTRAINT "GrowthRecord_milestoneId_fkey"
      FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'GrowthRecord_jobId_fkey'
  ) THEN
    ALTER TABLE "GrowthRecord"
      ADD CONSTRAINT "GrowthRecord_jobId_fkey"
      FOREIGN KEY ("jobId") REFERENCES "JobPosting"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
