import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import type { BaselineSnapshotData, UnifiedProfileInput } from "@/shared/career/CareerTypes";

export type BaselineResolution =
  | { action: "KEEP"; baseline: BaselineSnapshotData }
  | {
      action: "CREATE";
      data: {
        profileId: string;
        major: string;
        year: string;
        skills: string[];
        experience: string;
        months: number | null;
        projects: string;
        availability: UnifiedProfileInput["availability"];
        classSchedule: UnifiedProfileInput["classSchedule"];
        weeklySessions: number | null;
        hasCv: boolean;
        createdAt: Date;
      };
    };

/**
 * Guarantees a strictly single immutable baseline snapshot per profile.
 * Works both with and without an uploaded CV, and never overwrites an existing baseline.
 */
export function resolveImmutableBaseline(
  existingBaseline: BaselineSnapshotData | null,
  profileId: string,
  input: UnifiedProfileInput,
  hasCv: boolean,
  now = new Date(),
): BaselineResolution {
  if (existingBaseline) {
    return { action: "KEEP", baseline: existingBaseline };
  }
  return {
    action: "CREATE",
    data: {
      profileId,
      major: input.major,
      year: input.year,
      skills: dedupeCanonicalSkills(input.skills),
      experience: input.experience,
      months: input.months,
      projects: input.projects,
      availability: input.availability,
      classSchedule: input.classSchedule,
      weeklySessions: input.weeklySessions,
      hasCv,
      createdAt: now,
    },
  };
}
