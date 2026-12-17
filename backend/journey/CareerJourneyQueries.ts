import { db } from "@/backend/database/PrismaClient";
import { skillsSchema } from "@/backend/profile/ProfileData";
import { normalize } from "@/shared/matching/JobMatchingRules";

export async function readExperienceTree(userId: string) {
  const milestones = {
    select: { id: true, title: true, learned: true, completedAt: true },
    orderBy: { createdAt: "asc" as const },
  };
  const [initial, profile, journeys, other] = await Promise.all([
    db.progressRecord.findFirst({
      where: { userId, kind: "BASELINE" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { createdAt: true, skills: true },
    }),
    db.studentProfile.findUnique({ where: { userId }, select: { skills: true } }),
    db.careerJourney.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, title: true, milestones },
    }),
    db.milestone.findMany({ ...milestones, where: { userId, journeyId: null } }),
  ]);
  const skills = skillsSchema.parse(initial?.skills ?? []);
  const baseline = new Set(skills.map(skill => normalize(skill)));
  const added = skillsSchema.parse(profile?.skills ?? []).filter(skill => !baseline.has(normalize(skill)));
  return { started: initial?.createdAt, skills, added, journeys, other };
}

export function readCareerJourney(userId: string, id: string) {
  return db.careerJourney.findFirst({
    where: { id, userId },
    include: {
      milestones: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: { job: { select: { confirmedAt: true } } },
      },
    },
  });
}

export function findJourney(userId: string, id: string) {
  return db.careerJourney.findFirst({ where: { id, userId }, select: { id: true } });
}

export function findJourneyAssessment(userId: string, jobId: string, id: string) {
  return db.matchAssessment.findFirst({
    where: { id, jobId, userId },
    select: { id: true, job: { select: { id: true, title: true } } },
  });
}
