import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { readProfile, safeSkills } from "@/backend/profile/ProfileData";
import { readBaseline } from "@/backend/profile/ProfileService";
import { computeGrowthProgress } from "@/shared/journey/GrowthComparison";
import { sortGrowthRecordsByDate } from "@/shared/journey/GrowthRecordRules";
import type { GrowthRecordData } from "@/shared/career/CareerTypes";
import { newSkills, progressMetrics, taskStatistics } from "./JourneyProgressMetrics";

function missingSkills(items: unknown) {
  const result = itemSchema.safeParse(items);
  if (!result.success) return [];
  return result.data
    .filter(item => item.kind === "SKILL" && item.type !== "UNCLEAR" && item.outcome === "GAP")
    .map(item => item.value);
}

export async function readSkillGaps(userId: string) {
  const assessments = await db.matchAssessment.findMany({
    where: { userId, job: visibleJobsWhere(userId) },
    distinct: ["jobId"],
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { items: true },
  });
  return assessments.flatMap(entry => missingSkills(entry.items));
}

export async function readProgressStats(userId: string) {
  const [tasks, progress, growth, jobs] = await Promise.all([
    db.milestone.findMany({
      where: { userId },
      select: { learningDraft: true, createdAt: true, completedAt: true, dueDate: true },
    }),
    db.progressRecord.findMany({ where: { userId, kind: "MILESTONE" }, select: { skills: true } }),
    db.growthRecord.findMany({ where: { userId }, select: { skillsGained: true } }),
    db.matchAssessment.groupBy({ by: ["jobId"], where: { userId } }),
  ]);
  const skills = newSkills([
    ...progress.flatMap(row => safeSkills(row.skills ?? [])),
    ...growth.flatMap(row => safeSkills(row.skillsGained)),
  ], []);
  return { ...taskStatistics(tasks), skills: skills.length, jobs: jobs.length };
}

export async function readJourney(userId: string) {
  const [profile, baseline, milestones, timeline, growthRows, rawAssessedJobs, saved, cvCount] =
    await Promise.all([
      readProfile(userId),
      readBaseline(userId),
      db.milestone.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
      db.progressRecord.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
      db.growthRecord.findMany({
        where: { userId },
        include: {
          job: { select: { id: true, title: true, company: true } },
          milestone: { select: { id: true, title: true, successCriteria: true } },
        },
        orderBy: [{ achievedOn: "desc" }, { createdAt: "desc" }],
      }),
      db.jobPosting.findMany({
        where: {
          AND: [
            visibleJobsWhere(userId),
            { OR: [{ assessments: { some: { userId } } }, { saved: { some: { userId } } }] },
          ],
        },
        select: {
          id: true,
          title: true,
          company: true,
          saved: { where: { userId }, select: { userId: true, jobId: true, createdAt: true } },
          assessments: {
            where: { userId },
            orderBy: { createdAt: "desc" },
            select: { id: true, percent: true, items: true, createdAt: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      db.savedJob.count({ where: { userId } }),
      db.cvSnapshot.count({ where: { profile: { userId } } }),
    ]);

  const assessedJobs = rawAssessedJobs.map((job) => ({
    ...job,
    saved: job.saved[0] ?? null,
  }));

  const growthRecords: GrowthRecordData[] = sortGrowthRecordsByDate(
    growthRows.map((row) => ({
      id: row.id,
      title: row.title,
      knowledge: row.knowledge,
      skillsGained: safeSkills(row.skillsGained),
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

  const unresolvedGapSkills = assessedJobs.flatMap(job => missingSkills(job.assessments[0]?.items));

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
    .flatMap((event) => safeSkills(event.skills));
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
    baseline,
    addedSkills,
    practicedSkills,
    assessed: assessedJobs.filter((job) => job.assessments.length > 0).length,
    ...metrics,
  };
}

export type Journey = Awaited<ReturnType<typeof readJourney>>;
