import { db } from "@/backend/database/PrismaClient";
import { profileId } from "@/backend/profile/ProfileData";

export async function readHomeOverview() {
  const [profile, journeys, totalJourneys, assessment, completedMilestones] = await Promise.all([
    db.studentProfile.findUnique({
      where: { id: profileId },
      select: { snapshots: { take: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { original: true } } },
    }),
    db.careerJourney.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 2,
      select: { id: true, title: true, _count: { select: { milestones: true } } },
    }),
    db.careerJourney.count(),
    db.matchAssessment.findFirst({
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: { id: true, percent: true, updatedAt: true, job: { select: { id: true, title: true } } },
    }),
    db.milestone.count({ where: { status: "COMPLETED" } }),
  ]);
  const counts = journeys.length ? await db.milestone.groupBy({
    by: ["journeyId"],
    where: { journeyId: { in: journeys.map(({ id }) => id) }, status: "COMPLETED" },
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
