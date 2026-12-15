import { db } from "@/backend/database/PrismaClient";
import { profileId, skillsSchema } from "@/backend/profile/ProfileData";
import { normalize } from "@/shared/matching/JobMatchingRules";

export async function readExperienceTree() {
  const milestones = {
    select: { id: true, title: true, learned: true, completedAt: true },
    orderBy: { createdAt: "asc" as const },
  };
  const [initial, profile, journeys, other] = await Promise.all([
    db.progressRecord.findFirst({
      where: { kind: "BASELINE" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { createdAt: true, skills: true },
    }),
    db.studentProfile.findUnique({ where: { id: profileId }, select: { skills: true } }),
    db.careerJourney.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, title: true, milestones },
    }),
    db.milestone.findMany({ ...milestones, where: { journeyId: null } }),
  ]);
  const skills = skillsSchema.parse(initial?.skills ?? []);
  const baseline = new Set(skills.map(skill => normalize(skill)));
  const added = skillsSchema.parse(profile?.skills ?? []).filter(skill => !baseline.has(normalize(skill)));
  return { started: initial?.createdAt, skills, added, journeys, other };
}

export function readCareerJourney(id: string) {
  return db.careerJourney.findUnique({
    where: { id },
    include: {
      milestones: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: { job: { select: { confirmedAt: true } } },
      },
    },
  });
}

export function findJourney(id: string) {
  return db.careerJourney.findUnique({ where: { id }, select: { id: true } });
}

export function findJourneyAssessment(jobId: string, id: string) {
  return db.matchAssessment.findFirst({
    where: { id, jobId },
    select: { id: true, job: { select: { id: true, title: true } } },
  });
}
