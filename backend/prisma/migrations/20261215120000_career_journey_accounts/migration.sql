ALTER TABLE "CareerJourney" ADD COLUMN "userId" TEXT;

-- Journeys from the single-user version belong to the existing legacy account.
INSERT INTO "User" ("id", "email", "name", "passwordHash", "createdAt", "updatedAt")
SELECT 'legacy-student', 'legacy@michii.local', 'Hồ sơ cũ', 'disabled', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "CareerJourney")
ON CONFLICT ("id") DO NOTHING;

UPDATE "CareerJourney" SET "userId" = 'legacy-student' WHERE "userId" IS NULL;
ALTER TABLE "CareerJourney" ALTER COLUMN "userId" SET NOT NULL;

CREATE INDEX "CareerJourney_userId_createdAt_idx" ON "CareerJourney"("userId", "createdAt");
ALTER TABLE "CareerJourney" ADD CONSTRAINT "CareerJourney_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
