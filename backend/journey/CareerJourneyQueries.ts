import { z } from "zod";
import type { ProgressRecord } from "@prisma/client";
import { achievementSchema, readLevel } from "@/shared/milestones/Level";
import { db } from "@/backend/database/PrismaClient";
import { skillsSchema } from "@/backend/profile/ProfileData";
import type { ExperienceNode } from "@/shared/journey/ExperienceTree";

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
  const [progress, milestones, growth, cvs, assessments, saved, journeys] = await Promise.all([
    db.progressRecord.findMany({
      where: { userId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, kind: true, title: true, detail: true, createdAt: true, skills: true, milestoneId: true, learningResult: true, milestone: { select: { completedAt: true } } },
    }),
    db.milestone.findMany({
      where: { userId },
      select: { id: true, title: true, type: true, dueDate: true, learningDraft: true, createdAt: true, status: true },
    }),
    db.growthRecord.findMany({
      where: { userId },
      select: { id: true, title: true, knowledge: true, createdAt: true, achievedOn: true, milestoneId: true },
    }),
    db.cvSnapshot.findMany({ where: { profile: { userId } }, select: { id: true, original: true, createdAt: true } }),
    db.matchAssessment.findMany({
      where: { userId }, select: { id: true, jobId: true, createdAt: true, percent: true, job: { select: { title: true } } },
    }),
    db.savedJob.findMany({ where: { userId }, select: { jobId: true, createdAt: true, job: { select: { title: true } } } }),
    db.careerJourney.findMany({ where: { userId }, select: { id: true, title: true, createdAt: true } }),
  ]);
  const initial = progress.find(item => item.kind === "BASELINE");
  const completed = progress.filter(item => item.kind === "MILESTONE");
  const achievements = collectAchievements(completed);
  const achievementIds = new Set(achievements.map(item => item.id));
  const completionsByMilestone = new Map(completed.map(item => [item.milestoneId ?? item.title, item]));
  const learningIds = new Set(milestones.filter(item => item.type === "SKILL" || readLevel(item.learningDraft)).map(item => item.id));
  const nodes: ExperienceNode[] = [];

  let previousSkills = skillsSchema.parse(initial?.skills ?? []);
  for (const item of progress) {
    if (item.kind !== "PROFILE") continue;
    const skills = skillsSchema.parse(item.skills ?? []);
    const added = skills.filter(skill => !previousSkills.includes(skill));
    previousSkills = skills;
    if (item.detail.startsWith("CV:") && cvs.some(cv => item.detail === `CV: ${cv.original}` &&
      Math.abs(cv.createdAt.getTime() - item.createdAt.getTime()) < 1000)) continue;
    nodes.push({ id: `profile:${item.id}`, kind: "profile", title: "Cập nhật hồ sơ năng lực", createdAt: item.createdAt.toISOString(), href: "/profile", detail: added.join(", ") });
  }

  for (const item of milestones) {
    const level = readLevel(item.learningDraft);
    const isLearning = learningIds.has(item.id);
    const completion = isLearning ? completionsByMilestone.get(item.id) : undefined;
    const createdAt = level?.acceptedAt ?? item.createdAt.toISOString();
    nodes.push({
      id: `milestone:${item.id}`, kind: "milestone", title: item.title, createdAt,
      href: `/milestones/${item.id}`,
      learning: isLearning && (item.status === "OPEN" || completion) ? {
        dueDate: item.dueDate, completionId: completion ? `completed:${completion.id}` : undefined,
      } : undefined,
      detail: level ? `${level.checked.length}/${level.steps.length} bước` : !isLearning && item.status === "OPEN" ? "Đang thực hiện" : undefined,
      batchId: level ? `${level.stage}:${createdAt}` : undefined,
    });
  }

  for (const item of completed) {
    nodes.push({
      id: `completed:${item.id}`, kind: "completed", title: item.title,
      createdAt: (item.milestone?.completedAt ?? item.createdAt).toISOString(),
      href: achievementIds.has(item.id) ? `/journeys/achievements?level=${item.id}#earned-${item.id}`
        : item.milestoneId ? `/milestones/${item.milestoneId}` : `/journey#progress-${item.id}`,
      parentId: item.milestoneId && !learningIds.has(item.milestoneId) ? `milestone:${item.milestoneId}` : undefined,
    });
  }

  for (const item of growth) {
    const completion = completionsByMilestone.get(item.milestoneId ?? item.title);
    if (completion && completion.title === item.title && completion.detail === item.knowledge &&
      Math.abs(completion.createdAt.getTime() - item.createdAt.getTime()) < 1000) continue;
    nodes.push({ id: `growth:${item.id}`, kind: "growth", title: item.title, createdAt: item.createdAt.toISOString(), activityDate: item.achievedOn, href: `/journey#growth-${item.id}` });
  }

  for (const item of cvs) {
    nodes.push({ id: `cv:${item.id}`, kind: "cv", title: item.original, createdAt: item.createdAt.toISOString(), href: "/profile?cv=1#profile-cv" });
  }
  for (const item of assessments) {
    nodes.push({ id: `assessment:${item.id}`, kind: "assessment", title: item.job.title, createdAt: item.createdAt.toISOString(), href: `/jobs/${item.jobId}/match?assessment=${item.id}`, detail: item.percent === null ? undefined : `Phù hợp ${item.percent}%` });
  }
  for (const item of saved) {
    nodes.push({ id: `saved:${item.jobId}`, kind: "saved", title: item.job.title, createdAt: item.createdAt.toISOString(), href: `/jobs?view=${item.jobId}` });
  }
  for (const item of journeys) {
    nodes.push({ id: `journey:${item.id}`, kind: "journey", title: item.title, createdAt: item.createdAt.toISOString(), href: `/journeys/${item.id}` });
  }

  return {
    started: initial?.createdAt, skills: skillsSchema.parse(initial?.skills ?? []), nodes, achievements,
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
