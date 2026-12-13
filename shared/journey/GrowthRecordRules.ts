import { z } from "zod";
import { long, required } from "@/shared/FormValidation";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import { validDueDate } from "@/shared/milestones/MilestoneRules";

const optionalEvidenceUrl = z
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
    "URL minh chứng phải có định dạng http:// hoặc https:// hợp lệ.",
  )
  .refine((value) => value.length <= 2048, "URL minh chứng tối đa 2.048 ký tự.");

export const growthRecordSchema = z.object({
  title: required("Hãy nhập tiêu đề thành quả đã đạt được."),
  knowledge: long.min(1, "Hãy ghi nhận kiến thức bạn đã học được."),
  skillsGained: z
    .array(z.string().trim().min(1))
    .max(40, "Tối đa 40 kỹ năng trong một bản ghi.")
    .transform((items) => dedupeCanonicalSkills(items)),
  experienceGained: long.optional().default(""),
  projectsGained: long.optional().default(""),
  evidenceUrl: optionalEvidenceUrl.transform((value) => value || null),
  achievedOn: z.string().trim().refine(validDueDate, "Ngày thực hiện không hợp lệ (định dạng YYYY-MM-DD)."),
  milestoneId: z.string().trim().max(120).optional().transform((value) => value || null),
  jobId: z.string().trim().max(120).optional().transform((value) => value || null),
});

export type ValidatedGrowthRecordInput = z.infer<typeof growthRecordSchema>;

export function sortGrowthRecordsByDate<T extends { achievedOn: string; createdAt: Date | string }>(
  records: ReadonlyArray<T>,
): T[] {
  return [...records].sort((a, b) => {
    const byDate = b.achievedOn.localeCompare(a.achievedOn);
    if (byDate !== 0) return byDate;
    const timeA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
    const timeB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });
}
