ALTER TABLE "JobPosting" ADD COLUMN "companyUrl" TEXT;

UPDATE "JobPosting"
SET "companyUrl" = 'https://www.bosch.com.vn/'
WHERE "externalSource" = 'Bosch Careers';
