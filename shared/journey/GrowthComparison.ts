import { dedupeCanonicalSkills, plainText } from "@/shared/matching/SkillDictionary";
import type { GrowthProgressSummary } from "@/shared/career/CareerTypes";

export type GrowthComparisonInput = {
  baseline: {
    skills: string[];
    months: number | null;
    createdAt: Date;
  } | null;
  currentProfile: {
    skills: string[];
    months: number | null;
  } | null;
  growthRecords: ReadonlyArray<{ skillsGained: string[] }>;
  milestones: ReadonlyArray<{ title: string; status: string; targetSkill?: string | null }>;
  unresolvedGapSkills?: string[];
};

export function computeGrowthProgress(input: GrowthComparisonInput): GrowthProgressSummary {
  const baselineSkills = dedupeCanonicalSkills(input.baseline?.skills ?? []);
  const baselineSet = new Set(baselineSkills.map(plainText));

  const profileSkills = dedupeCanonicalSkills(input.currentProfile?.skills ?? []);
  const profileSet = new Set(profileSkills.map(plainText));

  // Keep profile skills distinct from practiced skills (Team A principle):
  // students choose explicitly when to promote practiced skills into their matching profile.
  const practicedAll = dedupeCanonicalSkills(input.growthRecords.flatMap((record) => record.skillsGained));
  const practicedSkills = practicedAll.filter((skill) => !profileSet.has(plainText(skill)));

  const combinedCurrentSkills = dedupeCanonicalSkills([...profileSkills, ...practicedAll]);
  const currentSet = new Set(combinedCurrentSkills.map(plainText));

  const newlyAcquiredSkills = profileSkills.filter((skill) => !baselineSet.has(plainText(skill)));

  const baselineMonths = input.baseline?.months ?? null;
  const currentMonths = input.currentProfile?.months ?? null;
  const monthsDelta =
    baselineMonths !== null && currentMonths !== null ? currentMonths - baselineMonths : null;

  const milestonesTotal = input.milestones.length;
  const milestonesCompleted = input.milestones.filter((m) => m.status === "COMPLETED").length;
  const milestoneCompletionPercent =
    milestonesTotal > 0 ? Math.round((milestonesCompleted * 100) / milestonesTotal) : 0;

  const nextImprovements: string[] = [];
  const seenImprovement = new Set<string>();

  for (const milestone of input.milestones) {
    if (milestone.status === "OPEN") {
      const label = `Hoàn thành cột mốc đang mở: ${milestone.title}`;
      const key = plainText(label);
      if (!seenImprovement.has(key)) {
        seenImprovement.add(key);
        nextImprovements.push(label);
      }
    }
  }

  for (const gapSkill of dedupeCanonicalSkills(input.unresolvedGapSkills ?? [])) {
    if (!currentSet.has(plainText(gapSkill))) {
      const label = `Bổ sung kỹ năng còn thiếu từ JD đã đối chiếu: ${gapSkill}`;
      const key = plainText(label);
      if (!seenImprovement.has(key)) {
        seenImprovement.add(key);
        nextImprovements.push(label);
      }
    }
  }

  return {
    hasBaseline: Boolean(input.baseline),
    baselineDate: input.baseline?.createdAt ?? null,
    baselineSkills,
    currentSkills: profileSkills,
    newlyAcquiredSkills,
    practicedSkills,
    baselineMonths,
    currentMonths,
    monthsDelta,
    milestonesTotal,
    milestonesCompleted,
    milestoneCompletionPercent,
    growthRecordCount: input.growthRecords.length,
    nextImprovements: nextImprovements.slice(0, 5),
  };
}
