import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { days, timePattern } from "@/shared/matching/JobMatchingRules";
import { PLAN_B_PROFILE_ID } from "@/shared/planb/PlanBTypes";

export const profileId = PLAN_B_PROFILE_ID;
export const slotSchema = z
  .object({
    day: z.number().refine((day) => days.includes(day), "Ngày trong tuần phải từ Thứ 2 đến Chủ nhật."),
    start: z.string().regex(timePattern, "Giờ bắt đầu phải có dạng HH:MM."),
    end: z.string().regex(timePattern, "Giờ kết thúc phải có dạng HH:MM."),
  })
  .refine((slot) => slot.start < slot.end, "Giờ kết thúc phải sau giờ bắt đầu.");
export const slotsSchema = z.array(slotSchema).max(28);
export const skillsSchema = z.array(z.string());

export async function readProfile() {
  const profile = await db.studentProfile.findUnique({
    where: { id: profileId },
    include: {
      snapshots: {
        take: 5,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, original: true, createdAt: true },
      },
      baseline: true,
    },
  });
  if (!profile) return null;
  return {
    ...profile,
    skills: skillsSchema.parse(profile.skills),
    availability: slotsSchema.parse(profile.availability),
    classSchedule: slotsSchema.parse(profile.classSchedule),
    baseline: profile.baseline
      ? {
          ...profile.baseline,
          skills: skillsSchema.parse(profile.baseline.skills),
          availability: slotsSchema.parse(profile.baseline.availability),
          classSchedule: slotsSchema.parse(profile.baseline.classSchedule),
        }
      : null,
  };
}

export type Profile = NonNullable<Awaited<ReturnType<typeof readProfile>>>;
