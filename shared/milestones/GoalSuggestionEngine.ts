import { canonicalSkill, plainText } from "@/shared/matching/SkillDictionary";
import { type Item } from "@/shared/matching/JobMatchingRules";
import { calendarToday } from "@/shared/milestones/MilestoneRules";
import type { GoalCandidate } from "@/shared/career/CareerTypes";

export function addCalendarDays(ymd: string, daysToAdd: number): string {
  const date = new Date(`${ymd}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + daysToAdd);
  return date.toISOString().slice(0, 10);
}

export type GoalSuggestionOutput = {
  jobId: string;
  jobTitle: string;
  missingSkills: string[];
  candidates: GoalCandidate[];
  emptyReason: string | null;
};

export function generateGoalCandidates(params: {
  jobId: string;
  jobTitle: string;
  items: Item[];
  today?: string;
}): GoalSuggestionOutput {
  const today = params.today ?? calendarToday();
  const skillGaps = params.items
    .filter((item) => item.kind === "SKILL" && item.type !== "UNCLEAR" && item.outcome === "GAP")
    .sort((a, b) => (a.type === "REQUIRED" ? 0 : 1) - (b.type === "REQUIRED" ? 0 : 1));

  const seenSkills = new Map<string, { canonical: string; type: "REQUIRED" | "PREFERRED" }>();
  for (const item of skillGaps) {
    const canonical = canonicalSkill(item.value);
    const key = plainText(canonical);
    if (!key) continue;
    const prev = seenSkills.get(key);
    const reqType = item.type === "REQUIRED" ? "REQUIRED" : "PREFERRED";
    if (!prev || (reqType === "REQUIRED" && prev.type !== "REQUIRED")) {
      seenSkills.set(key, { canonical, type: reqType });
    }
  }

  const candidates: GoalCandidate[] = [];
  const missingSkills = [...seenSkills.values()].map((s) => s.canonical);

  for (const { canonical, type } of seenSkills.values()) {
    const levelText = type === "REQUIRED" ? "yêu cầu bắt buộc" : "yêu cầu ưu tiên";
    const keyBase = plainText(canonical).replace(/\s+/g, "-");

    candidates.push({
      key: `${params.jobId}:skill:${keyBase}`,
      title: `Học & thực hành nền tảng ${canonical}`,
      type: "SKILL",
      targetSkill: canonical,
      rationale: `${canonical} là ${levelText} của vị trí "${params.jobTitle}" nhưng chưa xuất hiện trong hồ sơ hiện tại.`,
      completionCriteria: `Hoàn thành ít nhất 1 bài thực hành nhỏ bằng ${canonical} và ghi lại 3 kiến thức cốt lõi đã nắm được.`,
      description: `Tập trung học các khái niệm cốt lõi của ${canonical} gắn trực tiếp với yêu cầu công việc "${params.jobTitle}".`,
      suggestedDueDate: addCalendarDays(today, 7),
      jobId: params.jobId,
    });
  }

  return {
    jobId: params.jobId,
    jobTitle: params.jobTitle,
    missingSkills,
    candidates,
    emptyReason:
      candidates.length === 0
        ? "JD này chưa có kỹ năng cần bổ sung được xác định từ kết quả đối chiếu."
        : null,
  };
}

function normalizedKeyText(value: string): string {
  return plainText(value).replace(/\s+/g, " ");
}

export function isDuplicateMilestone(
  existing: ReadonlyArray<{ title: string; type: string; targetSkill?: string | null; jobId?: string | null }>,
  candidate: { title: string; type: string; targetSkill?: string | null; jobId?: string | null },
): boolean {
  const targetTitle = normalizedKeyText(candidate.title);
  const targetSkill = candidate.targetSkill ? normalizedKeyText(canonicalSkill(candidate.targetSkill)) : "";

  return existing.some((item) => {
    if ((item.jobId ?? "") !== (candidate.jobId ?? "")) return false;
    if (normalizedKeyText(item.title) === targetTitle) return true;
    if (
      targetSkill &&
      item.targetSkill &&
      normalizedKeyText(canonicalSkill(item.targetSkill)) === targetSkill &&
      item.type === candidate.type
    ) {
      return true;
    }
    return false;
  });
}
