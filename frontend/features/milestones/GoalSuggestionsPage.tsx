import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { readProfile } from "@/backend/profile/ProfileData";
import { MatchingService } from "@/shared/matching/JobMatchingRules";
import { generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { Back, Heading } from "@/frontend/components/SharedUi";
import { GoalSuggestionsForm } from "./GoalSuggestionsForm";

export default async function GoalSuggestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/jobs/${id}/goals`);

  const [job, profile, latestAssessment, existingMilestones] = await Promise.all([
    db.jobPosting.findFirst({
      where: { id, ...visibleJobsWhere(user.id) },
      include: { requirements: { orderBy: { order: "asc" } } },
    }),
    readProfile(user.id),
    db.matchAssessment.findFirst({
      where: { jobId: id, userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    db.milestone.findMany({
      where: { userId: user.id },
      select: { id: true, title: true, type: true, targetSkill: true, jobId: true },
    }),
  ]);

  if (!job) redirect("/jobs");

  const items = latestAssessment
    ? itemSchema.parse(latestAssessment.items)
    : new MatchingService().assess(
        profile,
        job.requirements.map(({ id: reqId, type, kind, value, sourceText }) => ({
          id: reqId,
          type,
          kind,
          value,
          sourceText,
        })),
      );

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
      <Back href={job.confirmedAt ? `/jobs/${job.id}/match` : `/jobs?job=${job.id}`}>
        {job.confirmedAt ? "Về kết quả đánh giá" : "Về chi tiết JD"}
      </Back>
      <Heading japanese="目標候補の選択・調整" title="Gợi ý & điều chỉnh mục tiêu">
        Dựa trên kỹ năng còn thiếu và mục cần làm rõ của vị trí <strong>{job.title}</strong> ({job.company}), chọn các
        cột mốc phù hợp và điều chỉnh hạn hoàn thành, tiêu chí đo lường.
      </Heading>
      <GoalSuggestionsForm jobId={job.id} candidates={selectable} emptyReason={generated.emptyReason} />
    </div>
  );
}
