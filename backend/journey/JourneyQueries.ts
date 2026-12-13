import { db } from "@/backend/database/PrismaClient";
import { readProfile, skillsSchema } from "@/backend/profile/ProfileData";
import { readBaseline } from "@/backend/profile/ProfileService";
import { newSkills, progressMetrics } from "./JourneyProgressMetrics";

export async function readJourney() {
  const [profile, baseline, milestones, timeline, assessedJobs, saved, cvCount, applications] = await Promise.all([
    readProfile(),
    readBaseline(),
    db.milestone.findMany({ orderBy: { createdAt: "desc" } }),
    db.progressRecord.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    db.jobPosting.findMany({
      where: { OR: [{ assessments: { some: {} } }, { saved: { isNot: null } }] },
      include: { saved: true, assessments: { orderBy: { createdAt: "desc" }, select: { id: true, percent: true, createdAt: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    db.savedJob.count(),
    db.cvSnapshot.count(),
    db.jobApplication.findMany({ orderBy: { updatedAt: "desc" }, take: 3, select: { id: true, title: true, company: true, status: true } }),
  ]);
  const initialSkills = baseline?.skills ?? [];
  const addedSkills = baseline ? newSkills(profile?.skills ?? [], initialSkills) : [];
  const practiced = timeline.filter((event) => event.kind === "MILESTONE").flatMap((event) => skillsSchema.parse(event.skills ?? []));
  const practicedSkills = newSkills(practiced, []);
  const metrics = progressMetrics(profile?.skills ?? [], initialSkills, milestones, cvCount);
  return {
    profile, milestones, timeline, assessedJobs, saved, applications,
    baseline, addedSkills, practicedSkills,
    assessed: assessedJobs.filter((job) => job.assessments.length > 0).length,
    ...metrics,
  };
}

export type Journey = Awaited<ReturnType<typeof readJourney>>;
