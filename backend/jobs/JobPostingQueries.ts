import { db } from "@/backend/database/PrismaClient";
import { PLAN_VARIANT, SHARED_PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

const include = { requirements: { orderBy: { order: "asc" as const } } };

export const readJob = (id: string) => db.jobPosting.findUnique({ where: { id }, include });

export const readJobs = () =>
  db.jobPosting.findMany({
    where: {
      OR: [{ sample: true }, { planVariant: { in: [SHARED_PLAN_VARIANT, PLAN_VARIANT] } }],
    },
    orderBy: [{ sample: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    include,
  });

export type Job = NonNullable<Awaited<ReturnType<typeof readJob>>>;
