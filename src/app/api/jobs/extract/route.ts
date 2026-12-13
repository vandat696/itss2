import { z } from "zod";
import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { extractRequirements } from "@/backend/jobs/JobRequirementExtraction";
import { validate } from "@/shared/FormValidation";

const schema = z.object({ text: z.string().trim().min(1, "Hãy dán nội dung JD.").max(20_000, "JD tối đa 20.000 ký tự.") });
export const POST = (request: Request) => handleApi(async () => {
  const { text } = validate(schema, await readJson(request));
  return json(extractRequirements(text));
});
