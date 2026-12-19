import { getT } from "@/backend/i18n/getT";
import type { SearchParams } from "@/frontend/routing/SearchParams";
import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { Back, Heading } from "@/frontend/components/SharedUi";
import { GoalSuggestionsForm } from "./GoalSuggestionsForm";

export default async function GoalSuggestionsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const { id } = await params;
  const { assessment } = await searchParams;
  const assessmentId = typeof assessment === "string" ? assessment : undefined;
  const user = await requireUser(`/jobs/${id}/goals`);

  const [job, latestAssessment, existingMilestones] = await Promise.all([
    db.jobPosting.findFirst({
      where: { id, ...visibleJobsWhere(user.id) },
      select: { id: true, title: true, company: true },
    }),
    db.matchAssessment.findFirst({
      where: { id: assessmentId, jobId: id, userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    db.milestone.findMany({
      where: { userId: user.id },
      select: { id: true, title: true, type: true, targetSkill: true, jobId: true },
    }),
  ]);

  if (!job) redirect("/jobs");

  if (assessmentId && !latestAssessment) redirect("/jobs");
  if (!latestAssessment) redirect(`/jobs/${id}/match`);
  const matchHref = `/jobs/${id}/match?assessment=${latestAssessment.id}`;
  const items = itemSchema.parse(latestAssessment.items);
  const generated = generateGoalCandidates({
    jobId: job.id,
    jobTitle: job.title,
    items,
  });

  const selectable = generated.candidates.map((candidate) => ({
    ...candidate,
    alreadyExists: isDuplicateMilestone(existingMilestones, candidate),
  }));

  return (
    <div className="reading-width">
      <Back href={matchHref}>
        {t(latestAssessment ? "Về kết quả đánh giá" : "Về chi tiết JD")}
      </Back>
      <Heading title={t("Chọn bài học")}>
        <strong>{job.title}</strong> · {job.company}
        {latestAssessment?.percent != null && <>{t(" · Phù hợp ")}{latestAssessment.percent}%</>}
      </Heading>
      <GoalSuggestionsForm assessmentId={latestAssessment?.id} matchHref={matchHref} jobId={job.id} candidates={selectable} emptyReason={generated.emptyReason} />
    </div>
  );
}
