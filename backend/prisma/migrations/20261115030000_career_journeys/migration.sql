CREATE TABLE "CareerJourney" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CareerJourney_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Milestone" ADD COLUMN "journeyId" TEXT, ADD COLUMN "assessmentId" TEXT;
CREATE INDEX "Milestone_journeyId_idx" ON "Milestone"("journeyId");
CREATE INDEX "Milestone_assessmentId_idx" ON "Milestone"("assessmentId");
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "CareerJourney"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "MatchAssessment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
