import { z } from "zod";
import { buildJobAiContext, buildStudentAiContext } from "@/backend/ai/AiContext";
import { buildJobAdvicePrompts } from "@/backend/ai/AiPrompts";
import { AiUnavailableError, generateJson } from "@/backend/ai/GeminiClient";
import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { getT } from "@/backend/i18n/getT";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { jobAdviceSchema } from "@/shared/ai/AiTypes";
import { validate } from "@/shared/FormValidation";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  jobId: z.string().trim().min(1, "Thiếu mã vị trí tuyển dụng.").max(120),
  assessmentId: z.string().trim().min(1).max(120).optional(),
});

export const POST = (request: Request) =>
  handleApi(async () => {
    const [user, t] = await Promise.all([requireApiUser(), getT()]);
    const input = validate(requestSchema, await readJson(request));

    const [jobContext, student, assessment] = await Promise.all([
      buildJobAiContext(user.id, input.jobId),
      buildStudentAiContext(user.id),
      db.matchAssessment.findFirst({
        where: {
          userId: user.id,
          jobId: input.jobId,
          ...(input.assessmentId ? { id: input.assessmentId } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, percent: true, items: true },
      }),
    ]);

    if (!jobContext) {
      throw new ApiError("Không tìm thấy tin tuyển dụng yêu cầu.", 404);
    }

    let assessmentText = "";
    if (assessment) {
      const parsedItems = itemSchema.safeParse(assessment.items);
      const lines = [`Overall score: ${assessment.percent !== null ? `${assessment.percent}%` : "undetermined"}`];
      if (parsedItems.success) {
        const gaps = parsedItems.data.filter((item) => item.outcome === "GAP").map((item) => item.value);
        const mets = parsedItems.data.filter((item) => item.outcome === "MET").map((item) => item.value);
        const unknowns = parsedItems.data.filter((item) => item.outcome === "UNKNOWN").map((item) => item.value);
        if (mets.length) lines.push(`Met: ${mets.join("; ")}`);
        if (gaps.length) lines.push(`Gaps: ${gaps.join("; ")}`);
        if (unknowns.length) lines.push(`Needs confirmation: ${unknowns.join("; ")}`);
      }
      assessmentText = lines.join("\n");
    }

    const prompts = buildJobAdvicePrompts({
      locale: t.locale,
      contextText: student.contextText,
      jobText: jobContext.jobText,
      assessmentText,
    });

    try {
      const advice = await generateJson({
        systemPrompt: prompts.systemPrompt,
        userPrompt: prompts.userPrompt,
        schema: jobAdviceSchema,
        temperature: 0.35,
      });
      return json(advice);
    } catch (error) {
      if (error instanceof AiUnavailableError) {
        throw new ApiError("Trợ lý AI hiện chưa được cấu hình. Vui lòng thử lại sau.", 503);
      }
      throw new ApiError("Trợ lý AI tạm thời bận. Bạn hãy thử lại sau ít phút.", 502);
    }
  });
