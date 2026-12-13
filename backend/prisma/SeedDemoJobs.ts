import { PrismaClient } from "@prisma/client";
import { commonDemoJobs } from "../../shared/jobs/CommonDemoJobs";
import { SHARED_PLAN_VARIANT } from "../../shared/planb/PlanBTypes";

const db = new PrismaClient();

async function seed() {
  for (const { criteria, ...job } of commonDemoJobs) {
    await db.jobPosting.upsert({
      where: { id: job.id },
      update: {
        planVariant: SHARED_PLAN_VARIANT,
        sessionsPerWeek: job.sessionsPerWeek,
        sourceUrl: job.sourceUrl,
      },
      create: {
        ...job,
        planVariant: SHARED_PLAN_VARIANT,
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
