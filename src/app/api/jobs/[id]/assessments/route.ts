import { readJob } from "@/backend/jobs/JobPostingQueries";
import { ApiError, handleApi, json } from "@/backend/http/JsonApi";
import { readAssessmentHistory, recordAssessment } from "@/backend/matching/AssessmentData";

type Context = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: Context) => handleApi(async () => {
  const { id } = await params;
  if (!await readJob(id)) throw new ApiError("Không tìm thấy tin tuyển dụng.", 404);
  return json(await readAssessmentHistory(id));
});

export const POST = (_: Request, { params }: Context) => handleApi(async () => {
  const { job, assessment } = await recordAssessment((await params).id);
  if (!job) throw new ApiError("Không tìm thấy tin tuyển dụng.", 404);
  if (!assessment) throw new ApiError("Hãy kiểm tra và xác nhận yêu cầu trước khi đối chiếu.", 409);
  return json(assessment);
});
