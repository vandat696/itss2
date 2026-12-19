import { db } from "@/backend/database/PrismaClient";

const include = { requirements: { orderBy: { order: "asc" as const } } };

export const visibleJobsWhere = (userId: string) => ({
  OR: [{ sample: true, userId: null }, { externalSource: { not: null }, userId: null }, { userId }],
});

export const readJob = (userId: string, id: string) =>
  db.jobPosting.findFirst({
    where: { id, ...visibleJobsWhere(userId) },
    include,
  });

export const readJobs = (userId: string) =>
  db.jobPosting.findMany({
    where: visibleJobsWhere(userId),
    orderBy: [{ sample: "asc" }, { createdAt: "desc" }, { id: "asc" }],
    include,
  });

export type Job = NonNullable<Awaited<ReturnType<typeof readJob>>>;

export const editableJobDraftWhere = (userId: string) => ({ userId, sample: false, confirmedAt: null });
