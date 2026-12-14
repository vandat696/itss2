import { db } from "@/backend/database/PrismaClient";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { readProfile, skillsSchema } from "@/backend/profile/ProfileData";
import { readBaseline } from "@/backend/profile/ProfileService";
import { computeGrowthProgress } from "@/shared/journey/GrowthComparison";
import { sortGrowthRecordsByDate } from "@/shared/journey/GrowthRecordRules";
import type { GrowthRecordData } from "@/shared/career/CareerTypes";
import { newSkills, progressMetrics } from "./JourneyProgressMetrics";

export async function readJourney() {
  const [profile, baseline, milestones, timeline, growthRows, assessedJobs, saved, cvCount, applications] =
    await Promise.all([
      readProfile(),
      readBaseline(),
      db.milestone.findMany({ orderBy: { createdAt: "desc" } }),
      db.progressRecord.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
      db.growthRecord.findMany({
        include: {
          job: { select: { id: true, title: true, company: true } },
          milestone: { select: { id: true, title: true, successCriteria: true } },
        },
        orderBy: [{ achievedOn: "desc" }, { createdAt: "desc" }],
      }),
      db.jobPosting.findMany({
        where: { OR: [{ assessments: { some: {} } }, { saved: { isNot: null } }] },
        include: {
          saved: true,
          assessments: {
            orderBy: { createdAt: "desc" },
            select: { id: true, percent: true, items: true, createdAt: true },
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
    ]);

  const growthRecords: GrowthRecordData[] = sortGrowthRecordsByDate(
    growthRows.map((row) => ({
      id: row.id,
      title: row.title,
      knowledge: row.knowledge,
      skillsGained: skillsSchema.parse(row.skillsGained),
      experienceGained: row.experienceGained,
      projectsGained: row.projectsGained,
      evidenceUrl: row.evidenceUrl,
      achievedOn: row.achievedOn,
      milestoneId: row.milestoneId,
      jobId: row.jobId,
      job: row.job,
      milestone: row.milestone,
      createdAt: row.createdAt,
    })),
  );

  const unresolvedGapSkills: string[] = [];
  for (const job of assessedJobs) {
    const latest = job.assessments[0];
    if (!latest) continue;
    const parsedItems = itemSchema.safeParse(latest.items);
    if (!parsedItems.success) continue;
    for (const item of parsedItems.data) {
      if (item.kind === "SKILL" && item.type !== "UNCLEAR" && item.outcome === "GAP") {
        unresolvedGapSkills.push(item.value);
      }
    }
  }

  const growthProgress = computeGrowthProgress({
    baseline: baseline
      ? {
          skills: baseline.skills,
          months: baseline.profile?.months ?? null,
          createdAt: baseline.createdAt,
        }
      : null,
    currentProfile: profile
      ? {
          skills: profile.skills,
          months: profile.months,
        }
      : null,
    growthRecords,
    milestones,
    unresolvedGapSkills,
  });

  const initialSkills = baseline?.skills ?? [];
  const addedSkills = baseline ? newSkills(profile?.skills ?? [], initialSkills) : [];
  const practicedFromProgress = timeline
    .filter((event) => event.kind === "MILESTONE")
    .flatMap((event) => skillsSchema.parse(event.skills ?? []));
  const practicedFromGrowth = growthRecords.flatMap((record) => record.skillsGained);
  const practicedSkills = newSkills([...practicedFromProgress, ...practicedFromGrowth], []);
  const metrics = progressMetrics(profile?.skills ?? [], initialSkills, milestones, cvCount);

  return {
    profile,
    milestones,
    timeline,
    growthRecords,
    growthProgress,
    assessedJobs,
    saved,
    applications,
    baseline,
    addedSkills,
    practicedSkills,
    assessed: assessedJobs.filter((job) => job.assessments.length > 0).length,
    ...metrics,
  };
}

export type Journey = Awaited<ReturnType<typeof readJourney>>;
