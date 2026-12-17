import { PrismaClient } from "@prisma/client";
import { seedDemoAccount } from "../auth/DemoAccount";
import { commonDemoJobs } from "../../shared/jobs/CommonDemoJobs";

const db = new PrismaClient();

async function seed() {
  const accountOnly = process.argv.includes("--account-only");
  await seedDemoAccount(db, accountOnly);
  if (accountOnly) return;

  for (const { criteria, ...job } of commonDemoJobs) {
    await db.jobPosting.upsert({
      where: { id: job.id },
      update: {
        sessionsPerWeek: job.sessionsPerWeek,
        sourceUrl: job.sourceUrl,
        userId: null,
        sample: true,
      },
      create: {
        ...job,
        userId: null,
        sample: true,
        requirements: {
          create: criteria.map(([type, kind, value, sourceText], order) => ({
            type,
            kind,
            value,
            sourceText: sourceText ?? "",
            reviewed: true,
            order,
          })),
        },
      },
    });
  }
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
