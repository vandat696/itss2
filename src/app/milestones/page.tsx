import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { getT } from "@/backend/i18n/getT";
import { Back } from "@/frontend/components/SharedUi";
import { JourneyMilestoneList } from "@/frontend/features/journey/JourneyMilestoneList";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";

export default async function MilestonesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireUser("/milestones");
  const [t, query, milestones] = await Promise.all([
    getT(),
    searchParams,
    db.milestone.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const completed = milestones.filter(item => item.status === "COMPLETED").length;
  const progress = milestones.length ? Math.round(100 * completed / milestones.length) : 0;
  return (
    <div className="reading-width">
      <Back href="/journeys">{t("Về cây kinh nghiệm")}</Back>
      <JourneyMilestoneList milestones={milestones} completed={completed} progress={progress}
        status={singleValues(query, ["status"]).status} baseHref="/milestones" primaryAction />
    </div>
  );
}
