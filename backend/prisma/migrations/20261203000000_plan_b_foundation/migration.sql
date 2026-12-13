-- Plan B isolated storage & Phase 2 data structures
ALTER TABLE "StudentProfile" ADD COLUMN "classSchedule" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "StudentProfile" ADD COLUMN "sessionsPerWeek" INTEGER;

CREATE TABLE "BaselineProfile" (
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
    "sessionsPerWeek" INTEGER,
    "hasCv" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BaselineProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BaselineProfile_profileId_key" ON "BaselineProfile"("profileId");

ALTER TABLE "BaselineProfile" ADD CONSTRAINT "BaselineProfile_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "JobPosting" ADD COLUMN "sessionsPerWeek" INTEGER;
ALTER TABLE "JobPosting" ADD COLUMN "sourceUrl" TEXT;
ALTER TABLE "JobPosting" ADD COLUMN "planVariant" TEXT NOT NULL DEFAULT 'A';

DROP INDEX IF EXISTS "MatchAssessment_jobId_jobRevision_profileRevision_key";
ALTER TABLE "MatchAssessment" ADD COLUMN "planVariant" TEXT NOT NULL DEFAULT 'B';
ALTER TABLE "MatchAssessment" ADD COLUMN "scheduleReport" JSONB;
ALTER TABLE "MatchAssessment" ADD COLUMN "note" TEXT NOT NULL DEFAULT '';
CREATE INDEX "MatchAssessment_jobId_planVariant_createdAt_idx" ON "MatchAssessment"("jobId", "planVariant", "createdAt");

ALTER TABLE "Milestone" ADD COLUMN "planVariant" TEXT NOT NULL DEFAULT 'B';
ALTER TABLE "Milestone" ADD COLUMN "completionCriteria" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Milestone" ADD COLUMN "rationale" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Milestone" ADD COLUMN "targetSkill" TEXT NOT NULL DEFAULT '';

CREATE TABLE "GrowthRecord" (
    "id" TEXT NOT NULL,
    "planVariant" TEXT NOT NULL DEFAULT 'B',
    "title" TEXT NOT NULL,
    "knowledge" TEXT NOT NULL,
    "skillsGained" JSONB NOT NULL DEFAULT '[]',
    "experienceGained" TEXT NOT NULL DEFAULT '',
    "evidenceUrl" TEXT,
    "achievedOn" TEXT NOT NULL,
    "milestoneId" TEXT,
    "jobId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrowthRecord_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "GrowthRecord_planVariant_achievedOn_idx" ON "GrowthRecord"("planVariant", "achievedOn");

ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "JobPosting"("id") ON DELETE SET NULL ON UPDATE CASCADE;
