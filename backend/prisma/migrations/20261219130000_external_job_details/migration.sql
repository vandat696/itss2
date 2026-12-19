ALTER TABLE "JobPosting"
  ADD COLUMN "externalQualifications" TEXT,
  ADD COLUMN "externalSkills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
