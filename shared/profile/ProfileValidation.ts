import { z } from "zod";
import { short } from "@/shared/FormValidation";
import { profileEntries } from "./ProfileEntries";
import { days, timePattern, type Slot } from "@/shared/matching/JobMatchingRules";

export const profileSlotSchema = z
  .object({
    day: z.number().int().refine((day) => days.includes(day), "Ngày trong tuần phải từ Thứ 2 (2) đến Chủ nhật (8)."),
    start: z.string().regex(timePattern, "Giờ bắt đầu phải có định dạng HH:MM hợp lệ."),
    end: z.string().regex(timePattern, "Giờ kết thúc phải có định dạng HH:MM hợp lệ."),
  })
  .refine((slot) => slot.start < slot.end, "Giờ kết thúc phải sau giờ bắt đầu.");

export const profileSlotsSchema = z.array(profileSlotSchema).max(28, "Tối đa 28 khung giờ.");

export const profileFormSchema = z.object({
  major: short.min(1, "Hãy nhập chuyên ngành của bạn."),
  year: short,
  skills: z.array(short.min(1)).max(60, "Tối đa 60 kỹ năng."),
  experience: profileEntries,
  projects: profileEntries,
  months: z
    .number({ message: "Số tháng kinh nghiệm phải là số nguyên từ 0 đến 600." })
    .int("Số tháng kinh nghiệm phải là số nguyên từ 0 đến 600.")
    .min(0, "Số tháng kinh nghiệm không được âm.")
    .max(600, "Số tháng kinh nghiệm tối đa là 600.")
    .nullable(),
  weeklySessions: z
    .number({ message: "Số buổi có thể làm việc mỗi tuần phải là số nguyên từ 0 đến 7." })
    .int("Số buổi có thể làm việc mỗi tuần phải là số nguyên từ 0 đến 7.")
    .min(0, "Số buổi có thể làm việc mỗi tuần phải từ 0 đến 7.")
    .max(7, "Số buổi có thể làm việc mỗi tuần phải từ 0 đến 7.")
    .nullable()
    .default(null),
  availability: profileSlotsSchema.default([]),
  classSchedule: profileSlotsSchema.default([]),
});

export type ValidatedProfileInput = z.infer<typeof profileFormSchema>;

export function parseOptionalNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^-?\d+$/.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}

export function validateProfileDraft(input: {
  major: string;
  year: string;
  skills: string[];
  experience: string;
  projects: string;
  months: number | null;
  weeklySessions: number | null;
  availability: Slot[];
  classSchedule: Slot[];
}): { ok: true; data: ValidatedProfileInput } | { ok: false; error: string } {
  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Vui lòng kiểm tra lại thông tin hồ sơ.",
    };
  }
  return { ok: true, data: parsed.data };
}
