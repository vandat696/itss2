import { db } from "@/backend/database/PrismaClient";
import { readLevel } from "@/shared/milestones/Level";

export async function readHomeOverview(userId: string) {
  const [profile, milestones, assessment, completedMilestones] = await Promise.all([
    db.studentProfile.findUnique({
      where: { userId },
      select: { snapshots: { take: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { original: true } } },
    }),
    db.milestone.findMany({
      where: { userId, status: "OPEN" },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: { id: true, title: true, learningDraft: true },
    }),
    db.matchAssessment.findFirst({
      where: { userId },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: { id: true, percent: true, updatedAt: true, job: { select: { id: true, title: true } } },
    }),
    db.milestone.count({ where: { userId, status: "COMPLETED" } }),
  ]);
  const lessons = milestones.flatMap(({ id, title, learningDraft }) => {
    const level = readLevel(learningDraft);
    return level ? [{ id, title, percent: Math.round(100 * level.checked.length / level.steps.length) }] : [];
  });
  return {
    hasProfile: Boolean(profile),
    cvName: profile?.snapshots[0]?.original,
    lessons: lessons.slice(0, 2),
    totalLessons: lessons.length,
    assessment, completedMilestones,
  };
}
