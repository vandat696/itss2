import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { milestoneInclude } from "./MilestoneService";

export async function readMilestonePage(userId: string, id: string, jobId?: string, assessmentId?: string) {
  const [milestone, jobs, assessment] = await Promise.all([
    id === "new" ? null : db.milestone.findFirst({ where: { id, userId }, include: milestoneInclude }),
    db.jobPosting.findMany({
      where: visibleJobsWhere(userId),
      orderBy: { title: "asc" },
      select: { id: true, title: true, confirmedAt: true, sample: true },
    }),
    jobId && assessmentId
      ? db.matchAssessment.findFirst({ where: { id: assessmentId, jobId, userId }, select: { id: true } })
      : null,
  ]);
  return { milestone, jobs, assessment, job: jobs.find((item) => item.id === jobId) };
}
