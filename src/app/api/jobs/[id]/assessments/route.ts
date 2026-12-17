import { z } from "zod";
import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { readAssessmentHistory, recordAssessment } from "@/backend/matching/AssessmentData";
import { classifyEvaluatedItems } from "@/shared/matching/EvaluationSummary";

export const dynamic = "force-dynamic";

const postBodySchema = z.object({
  note: z.string().trim().max(500).optional().default(""),
  forceNew: z.boolean().optional().default(false),
});

export const GET = (_: Request, { params }: { params: Promise<{ id: string }> }) =>
  handleApi(async () => {
    const user = await requireApiUser();
    const { id } = await params;
    if (!(await db.jobPosting.findFirst({ where: { id, ...visibleJobsWhere(user.id) }, select: { id: true } }))) {
      throw new ApiError("Không tìm thấy tin tuyển dụng.", 404);
    }
    const history = await readAssessmentHistory(user.id, id);
    return json({
      jobId: id,
      count: history.length,
      latest: history[0] ? { ...history[0], ...classifyEvaluatedItems(history[0].items) } : null,
      assessments: history,
    });
  });

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handleApi(async () => {
    const user = await requireApiUser();
    const { id } = await params;
    let options = { note: "", forceNew: false };
    if (request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      const raw = await readJson(request);
      const parsed = postBodySchema.safeParse(raw);
      if (!parsed.success) throw new ApiError("Dữ liệu đối chiếu không hợp lệ.", 400);
      options = parsed.data;
    }
    const { job, assessment } = await recordAssessment(user.id, id, options);
    if (!job) throw new ApiError("Không tìm thấy tin tuyển dụng.", 404);
    if (!assessment) throw new ApiError("Hãy xác nhận các điều kiện của tin tuyển dụng trước khi đối chiếu.", 409);
    const classified = classifyEvaluatedItems(assessment.items);
    return json(
      {
        assessment,
        ...classified,
        scheduleReport: assessment.scheduleReport,
      },
      201,
    );
  });
