import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";

export const readApplications = (userId: string) =>
  db.jobApplication.findMany({
    where: { userId },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    include: { job: { select: { id: true, sample: true } } },
  });

export const readApplication = (userId: string, id: string) =>
  db.jobApplication.findFirst({
    where: { id, userId },
    include: { events: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] } },
  });

export const applicationJobs = (userId: string) =>
  db.jobPosting.findMany({
    where: visibleJobsWhere(userId),
    orderBy: { title: "asc" },
    select: { id: true, title: true, company: true, applyUrl: true, sample: true },
  });

export const findApplicationForJob = (userId: string, jobId: string) =>
  db.jobApplication.findUnique({
    where: { userId_jobId: { userId, jobId } },
    select: { id: true },
  });
