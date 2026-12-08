import { db } from "@/backend/database/PrismaClient";
const include = { requirements: { orderBy: { order: "asc" as const } } };
export const readJob = (id: string) => db.jobPosting.findUnique({ where: { id }, include });
export const readJobs = () => db.jobPosting.findMany({ orderBy: [{ sample: "asc" }, { createdAt: "desc" }, { id: "asc" }], include });
export type Job = NonNullable<Awaited<ReturnType<typeof readJob>>>;
