import { z } from "zod";
import { readSkills } from "@/shared/profile/SkillRatings";
import { db } from "@/backend/database/PrismaClient";
import { days, timePattern } from "@/shared/matching/JobMatchingRules";
import type { BaselineSnapshotData } from "@/shared/career/CareerTypes";

export const slotSchema = z
  .object({
    day: z.number().refine((day) => days.includes(day)),
    start: z.string().regex(timePattern),
    end: z.string().regex(timePattern),
  })
  .refine((slot) => slot.start < slot.end, "Giờ kết thúc phải sau giờ bắt đầu.");
export const slotsSchema = z.array(slotSchema).max(28);
export const skillsSchema = z.array(z.string());

export async function readProfile(userId: string) {
  const profile = await db.studentProfile.findUnique({
    where: { userId },
    include: {
      baseline: true,
      snapshots: {
        take: 5,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, original: true, createdAt: true },
      },
    },
  });
  if (!profile) return null;
  const baseline: BaselineSnapshotData | null = profile.baseline
    ? {
        id: profile.baseline.id,
        profileId: profile.baseline.profileId,
        major: profile.baseline.major,
        year: profile.baseline.year,
        ...readSkills(profile.baseline.skills),
        experience: profile.baseline.experience,
        months: profile.baseline.months,
        projects: profile.baseline.projects,
        availability: slotsSchema.parse(profile.baseline.availability),
        classSchedule: slotsSchema.parse(profile.baseline.classSchedule),
        weeklySessions: profile.baseline.weeklySessions,
        hasCv: profile.baseline.hasCv,
        createdAt: profile.baseline.createdAt,
      }
    : null;

  return {
    ...profile,
    ...readSkills(profile.skills),
    availability: slotsSchema.parse(profile.availability),
    classSchedule: slotsSchema.parse(profile.classSchedule),
    baseline,
  };
}
export type Profile = NonNullable<Awaited<ReturnType<typeof readProfile>>>;
