ALTER TABLE "JobPosting"
  ADD COLUMN "externalSource" TEXT,
  ADD COLUMN "externalId" TEXT,
  ADD COLUMN "externalLocation" TEXT,
  ADD COLUMN "externalListed" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "postedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "JobPosting_externalSource_externalId_key"
  ON "JobPosting"("externalSource", "externalId");
