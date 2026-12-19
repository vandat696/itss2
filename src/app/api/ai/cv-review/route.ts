import { z } from "zod";
import { buildJobAiContext, buildStudentAiContext } from "@/backend/ai/AiContext";
import { buildCvReviewPrompts } from "@/backend/ai/AiPrompts";
import { AiUnavailableError, generateJson } from "@/backend/ai/GeminiClient";
import { requireApiUser } from "@/backend/auth/Session";
import { ApiError, handleApi, json } from "@/backend/http/JsonApi";
import { getT } from "@/backend/i18n/getT";
import { cvReviewSchema } from "@/shared/ai/AiTypes";
import { validate } from "@/shared/FormValidation";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  jobId: z.string().trim().min(1).max(120).optional(),
  cvText: z.string().trim().max(8000).optional(),
});

async function readOptionalJson(request: Request): Promise<unknown> {
  const raw = await request.text();
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError("Nội dung JSON không hợp lệ.", 400);
  }
}

export const POST = (request: Request) =>
  handleApi(async () => {
    const [user, t] = await Promise.all([requireApiUser(), getT()]);
    const input = validate(requestSchema, await readOptionalJson(request));

    const [student, jobContext] = await Promise.all([
      buildStudentAiContext(user.id),
      input.jobId ? buildJobAiContext(user.id, input.jobId) : Promise.resolve(null),
    ]);

    if (!student.hasProfile && !student.latestCvText && !input.cvText) {
      throw new ApiError("Hãy lưu hồ sơ hoặc tải lên CV trước khi nhờ AI đánh giá.", 400);
    }

    const prompts = buildCvReviewPrompts({
      locale: t.locale,
      contextText: student.contextText,
      targetJobText: jobContext?.jobText,
      extraCvText: input.cvText,
    });

    try {
      const review = await generateJson({
        systemPrompt: prompts.systemPrompt,
        userPrompt: prompts.userPrompt,
        schema: cvReviewSchema,
        temperature: 0.3,
      });
      return json({
        ...review,
        usedCvFile: Boolean(student.latestCvFileName),
        cvFileName: student.latestCvFileName,
      });
    } catch (error) {
      if (error instanceof AiUnavailableError) {
        throw new ApiError("Trợ lý AI hiện chưa được cấu hình. Vui lòng thử lại sau.", 503);
      }
      throw new ApiError("Trợ lý AI tạm thời bận. Bạn hãy thử lại sau ít phút.", 502);
    }
  });
