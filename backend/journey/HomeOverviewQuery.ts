import { db } from "@/backend/database/PrismaClient";
export async function readHomeOverview(userId: string) {
  const [profile, journeys, totalJourneys, assessment, completedMilestones] = await Promise.all([
    db.studentProfile.findUnique({
      where: { userId },
      select: { snapshots: { take: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { original: true } } },
    }),
    db.careerJourney.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 2,
      select: { id: true, title: true, _count: { select: { milestones: true } } },
    }),
    db.careerJourney.count({ where: { userId } }),
    db.matchAssessment.findFirst({
      where: { userId },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: { id: true, percent: true, updatedAt: true, job: { select: { id: true, title: true } } },
    }),
    db.milestone.count({ where: { userId, status: "COMPLETED" } }),
  ]);
  const counts = journeys.length ? await db.milestone.groupBy({
    by: ["journeyId"],
    where: { userId, journeyId: { in: journeys.map(({ id }) => id) }, status: "COMPLETED" },
    _count: { _all: true },
  }) : [];
  const completedByJourney = new Map(counts.map((row) => [row.journeyId, row._count._all]));
  return {
    hasProfile: Boolean(profile),
    cvName: profile?.snapshots[0]?.original,
    journeys: journeys.map(({ id, title, _count }) => ({
      id, title, percent: _count.milestones ? Math.round(100 * (completedByJourney.get(id) ?? 0) / _count.milestones) : 0,
    })),
    totalJourneys, assessment, completedMilestones,
  };
}
