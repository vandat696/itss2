import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json } from "@/backend/http/JsonApi";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { itemSchema, recordAssessment } from "@/backend/matching/AssessmentData";
import { generateGoalCandidates } from "@/shared/milestones/GoalSuggestionEngine";

export const dynamic = "force-dynamic";

export const GET = (request: Request) =>
  handleApi(async () => {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId")?.trim();
    if (!jobId) throw new ApiError("Vui lòng truyền tham số jobId.", 400);

    const job = await db.jobPosting.findFirst({
      where: { id: jobId, ...visibleJobsWhere(user.id) },
      select: { id: true, title: true, confirmedAt: true, sample: true },
    });
    if (!job) throw new ApiError("Không tìm thấy tin tuyển dụng.", 404);

    const latest = await db.matchAssessment.findFirst({
      where: { jobId, userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });

    if (!latest && (job.confirmedAt || job.sample)) {
      const recorded = await recordAssessment(user.id, jobId);
      if (recorded.assessment) {
        return json(
          generateGoalCandidates({
            jobId: job.id,
            jobTitle: job.title,
            items: recorded.assessment.items,
          }),
        );
      }
    }

    if (!latest) {
      return json({
        jobId: job.id,
        jobTitle: job.title,
        missingSkills: [],
        candidates: [],
        emptyReason: "Hãy xác nhận và đối chiếu tin tuyển dụng này trước để nhận gợi ý mục tiêu phù hợp.",
      });
    }

    return json(
      generateGoalCandidates({
        jobId: job.id,
        jobTitle: job.title,
        items: itemSchema.parse(latest.items),
      }),
    );
  });
