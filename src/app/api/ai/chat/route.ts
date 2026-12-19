import { buildStudentAiContext } from "@/backend/ai/AiContext";
import { buildAssistantSystemPrompt } from "@/backend/ai/AiPrompts";
import { AiUnavailableError, generateText } from "@/backend/ai/GeminiClient";
import { requireApiUser } from "@/backend/auth/Session";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { getT } from "@/backend/i18n/getT";
import { chatRequestSchema } from "@/shared/ai/AiTypes";
import { validate } from "@/shared/FormValidation";

export const dynamic = "force-dynamic";

export const POST = (request: Request) =>
  handleApi(async () => {
    const [user, t] = await Promise.all([requireApiUser(), getT()]);
    const input = validate(chatRequestSchema, await readJson(request));
    const student = await buildStudentAiContext(user.id);
    const systemPrompt = buildAssistantSystemPrompt({
      locale: t.locale,
      contextText: student.contextText,
    });

    try {
      const reply = await generateText({
        systemPrompt,
        history: input.history,
        userPrompt: input.message,
        temperature: 0.6,
        useCache: false,
      });
      return json({ reply });
    } catch (error) {
      if (error instanceof AiUnavailableError) {
        throw new ApiError("Trợ lý AI hiện chưa được cấu hình. Vui lòng thử lại sau.", 503);
      }
      throw new ApiError("Trợ lý AI tạm thời bận. Bạn hãy thử lại sau ít phút.", 502);
    }
  });
