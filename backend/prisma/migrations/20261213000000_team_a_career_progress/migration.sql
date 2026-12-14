ALTER TYPE "Criterion" ADD VALUE 'SESSIONS';

ALTER TABLE "StudentProfile" ADD COLUMN "weeklySessions" INTEGER;
ALTER TABLE "Milestone"
  ADD COLUMN "career" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "successCriteria" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "learningDraft" JSONB;
ALTER TABLE "ProgressRecord"
  ADD COLUMN "profileSnapshot" JSONB,
  ADD COLUMN "learningResult" JSONB,
  ADD COLUMN "milestoneId" TEXT;
CREATE UNIQUE INDEX "ProgressRecord_milestoneId_key" ON "ProgressRecord"("milestoneId");
ALTER TABLE "ProgressRecord" ADD CONSTRAINT "ProgressRecord_milestoneId_fkey"
  FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Preserve historic events. Only the earliest baseline is the starting point.
WITH baselines AS (
  SELECT "id", row_number() OVER (PARTITION BY "profileId" ORDER BY "createdAt", "id") AS position
  FROM "ProgressRecord" WHERE "kind" = 'BASELINE' AND "profileId" IS NOT NULL
)
UPDATE "ProgressRecord" SET "kind" = 'PROFILE'
FROM baselines WHERE "ProgressRecord"."id" = baselines."id" AND baselines.position > 1;

CREATE UNIQUE INDEX "ProgressRecord_one_baseline_per_profile"
  ON "ProgressRecord"("profileId") WHERE "kind" = 'BASELINE';
