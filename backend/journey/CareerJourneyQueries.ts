import { z } from "zod";
import { Prisma, type ProgressRecord } from "@prisma/client";
import { achievementSchema, readLevel } from "@/shared/milestones/Level";
import { db } from "@/backend/database/PrismaClient";
import { safeSkills } from "@/backend/profile/ProfileData";

function collectAchievements(records: Pick<ProgressRecord, "id" | "milestoneId" | "learningResult">[]) {
  return records.flatMap(record => {
    const saved = z.object({ achievement: achievementSchema }).safeParse(record.learningResult);
    return saved.success ? [{ ...saved.data.achievement, id: record.id, milestoneId: record.milestoneId }] : [];
  });
}

export async function readAchievements(userId: string) {
  const records = await db.progressRecord.findMany({
    where: { userId, kind: "MILESTONE" },
    select: { id: true, milestoneId: true, learningResult: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return collectAchievements(records);
}

export async function readExperienceTree(userId: string) {
  const [milestones, achievements, openSkillCount, completedMilestoneCount, growthCount, progressRecords] = await Promise.all([
    db.milestone.findMany({
      where: { userId, learningDraft: { path: ["level"], not: Prisma.AnyNull } },
      select: {
        id: true, title: true, dueDate: true, learningDraft: true,
        completedAt: true, result: { select: { id: true } },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    readAchievements(userId),
    db.milestone.count({ where: { userId, status: "OPEN", type: "SKILL" } }),
    db.milestone.count({ where: { userId, status: "COMPLETED" } }),
    db.growthRecord.count({ where: { userId } }),
    db.progressRecord.findMany({
      where: { userId, kind: { in: ["BASELINE", "PROFILE"] } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { kind: true, skills: true },
    }),
  ]);
  const earned = new Set(achievements.map(entry => entry.id));
  const tasks = milestones.flatMap(item => {
    const level = readLevel(item.learningDraft);
    if (!level) return [];
    return [{
      id: item.id,
      title: item.title,
      dueDate: item.dueDate,
      completedAt: item.completedAt,
      progress: `${level.checked.length}/${level.steps.length} bước`,
      href: item.completedAt && item.result && earned.has(item.result.id)
        ? `/journeys/achievements?level=${item.result.id}#earned-${item.result.id}`
        : `/milestones/${item.id}`,
    }];
  });

  const baselineRecord = progressRecords.find(item => item.kind === "BASELINE");
  const baselineSkillSet = new Set(safeSkills(baselineRecord?.skills).map(skill => skill.toLowerCase()));
  const newSkillSet = new Set<string>();
  for (const record of progressRecords) {
    if (record.kind !== "PROFILE") continue;
    for (const skill of safeSkills(record.skills)) {
      if (!baselineSkillSet.has(skill.toLowerCase())) {
        newSkillSet.add(skill.toLowerCase());
      }
    }
  }

  return {
    tasks,
    achievementCount: achievements.length,
    summary: {
      learningCount: openSkillCount,
      completedCount: completedMilestoneCount,
      growthCount,
      newSkillsCount: newSkillSet.size,
    },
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
