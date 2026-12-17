import { z } from "zod";
import { requireApiUser } from "@/backend/auth/Session";
import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { extractStructuredJd } from "@/shared/jobs/JobRequirementExtraction";
import { validate } from "@/shared/FormValidation";

export const dynamic = "force-dynamic";

const extractSchema = z.object({
  text: z.string().trim().min(1, "Hãy dán nội dung JD để phân tích.").max(20_000, "JD tối đa 20.000 ký tự."),
  sourceUrl: z
    .string()
    .trim()
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const parsed = new URL(value);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      "URL nguồn tin tuyển dụng cần có định dạng http:// hoặc https:// hợp lệ.",
    )
    .optional()
    .default(""),
});

export const POST = (request: Request) =>
  handleApi(async () => {
    await requireApiUser();
    const { text, sourceUrl } = validate(extractSchema, await readJson(request));
    return json(extractStructuredJd(text, sourceUrl || null));
  });
