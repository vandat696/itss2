import { z } from "zod";
import { achievementSchema, readLevel } from "@/shared/milestones/Level";
import { db } from "@/backend/database/PrismaClient";
import { skillsSchema } from "@/backend/profile/ProfileData";


export async function readAchievements(userId: string) {
  const records = await db.progressRecord.findMany({
    where: { userId, kind: "MILESTONE" },
    select: { id: true, milestoneId: true, learningResult: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return records.flatMap(record => {
    const saved = z.object({ achievement: achievementSchema }).safeParse(record.learningResult);
    return saved.success ? [{ ...saved.data.achievement, id: record.id, milestoneId: record.milestoneId }] : [];
  });
}

export async function readExperienceTree(userId: string) {
  const [initial, other, achievements] = await Promise.all([
    db.progressRecord.findFirst({
      where: { userId, kind: "BASELINE" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { createdAt: true, skills: true },
    }),
    db.milestone.findMany({
      where: { userId, status: "OPEN" },
      select: { id: true, title: true, learningDraft: true, createdAt: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    readAchievements(userId),
  ]);
  const skills = skillsSchema.parse(initial?.skills ?? []);
  const active = other.flatMap(item => {
    const level = readLevel(item.learningDraft);
    return level ? [{ ...level, acceptedAt: level.acceptedAt ?? item.createdAt.toISOString(), title: item.title, id: item.id }] : [];
  });
  return {
    started: initial?.createdAt, skills, active, achievements,
  };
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
