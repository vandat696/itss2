import { db } from "@/backend/database/PrismaClient";
import { readProfile, skillsSchema } from "@/backend/profile/ProfileData";
import { sortGrowthRecordsByDate } from "@/shared/journey/GrowthRecordRules";
import { PLAN_VARIANT, SHARED_PLAN_VARIANT } from "@/shared/planb/PlanBTypes";
import { progressMetrics } from "./JourneyProgressMetrics";

export async function readJourney() {
  const [profile, milestones, timeline, assessedJobs, saved, cvCount, applications, growthRecordsRaw, allJobs] =
    await Promise.all([
      readProfile(),
      db.milestone.findMany({ where: { planVariant: PLAN_VARIANT }, orderBy: { createdAt: "desc" } }),
      db.progressRecord.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
      db.jobPosting.findMany({
        where: {
          OR: [{ assessments: { some: { planVariant: PLAN_VARIANT } } }, { saved: { isNot: null } }],
        },
        include: {
          saved: true,
          assessments: {
            where: { planVariant: PLAN_VARIANT },
            orderBy: { createdAt: "desc" },
            select: { id: true, percent: true, createdAt: true, note: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      db.savedJob.count(),
      db.cvSnapshot.count(),
      db.jobApplication.findMany({
        orderBy: { updatedAt: "desc" },
        take: 3,
        select: { id: true, title: true, company: true, status: true },
      }),
      db.growthRecord.findMany({
        where: { planVariant: PLAN_VARIANT },
        include: {
          job: { select: { id: true, title: true, company: true } },
          milestone: { select: { id: true, title: true } },
        },
        orderBy: [{ achievedOn: "desc" }, { createdAt: "desc" }],
      }),
      db.jobPosting.findMany({
        where: { OR: [{ sample: true }, { planVariant: { in: [SHARED_PLAN_VARIANT, PLAN_VARIANT] } }] },
        orderBy: { title: "asc" },
        select: { id: true, title: true, company: true },
      }),
    ]);

  const initial = timeline.findLast((event) => event.kind === "BASELINE");
  const initialSkills = profile?.baseline?.skills ?? skillsSchema.parse(initial?.skills ?? []);
  const metrics = progressMetrics(profile?.skills ?? [], initialSkills, milestones, cvCount);

  const growthRecords = sortGrowthRecordsByDate(
    growthRecordsRaw.map((record) => ({
      ...record,
      skillsGained: skillsSchema.parse(record.skillsGained),
    })),
  );

  return {
    profile,
    milestones,
    timeline,
    assessedJobs,
    saved,
    applications,
    growthRecords,
    allJobs,
    initial,
    initialSkills,
    assessed: assessedJobs.filter((job) => job.assessments.length > 0).length,
    ...metrics,
  };
}

export type Journey = Awaited<ReturnType<typeof readJourney>>;
