import { db } from "@/backend/database/PrismaClient";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { readProfile } from "@/backend/profile/ProfileData";
import { MatchingService } from "@/shared/matching/JobMatchingRules";
import { generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId")?.trim();
    if (!jobId) {
      return Response.json({ error: "Vui lòng truyền tham số jobId." }, { status: 400 });
    }

    const [job, profile, latestAssessment, existingMilestones] = await Promise.all([
      db.jobPosting.findUnique({
        where: { id: jobId },
        include: { requirements: { orderBy: { order: "asc" } } },
      }),
      readProfile(),
      db.matchAssessment.findFirst({
        where: { jobId, planVariant: PLAN_VARIANT },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      }),
      db.milestone.findMany({
        where: { planVariant: PLAN_VARIANT },
        select: { id: true, title: true, type: true, targetSkill: true, jobId: true },
      }),
    ]);

    if (!job) {
      return Response.json({ error: "Không tìm thấy tin tuyển dụng." }, { status: 404 });
    }

    const items = latestAssessment
      ? itemSchema.parse(latestAssessment.items)
      : new MatchingService().assess(
          profile,
          job.requirements.map(({ id, type, kind, value, sourceText }) => ({
            id,
            type,
            kind,
            value,
            sourceText,
          })),
        );

    const output = generateGoalCandidates({
      jobId: job.id,
      jobTitle: job.title,
      items,
    });

    return Response.json({
      ...output,
      candidates: output.candidates.map((candidate) => ({
        ...candidate,
        alreadyExists: isDuplicateMilestone(existingMilestones, candidate),
      })),
    });
  } catch {
    return Response.json({ error: "Không thể tạo gợi ý mục tiêu lúc này." }, { status: 500 });
  }
}
