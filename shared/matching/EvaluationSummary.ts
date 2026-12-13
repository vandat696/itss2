import {
  assessmentSummary,
  MatchingService,
  score,
  type Evidence,
  type Item,
  type Requirement,
} from "@/shared/matching/JobMatchingRules";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";

export type CriterionEvaluationSummary = {
  percent: number | null;
  statusLabel: string;
  assessedCount: number;
  totalCount: number;
  strengths: Item[];
  gaps: Item[];
  needsConfirmation: Item[];
  missingSkills: string[];
  items: Item[];
  formulaNote: string;
};

export function classifyEvaluatedItems(items: Item[]): CriterionEvaluationSummary {
  const percent = score(items);
  const summary = assessmentSummary(items);

  const strengths: Item[] = [];
  const gaps: Item[] = [];
  const needsConfirmation: Item[] = [];

  for (const item of items) {
    if (item.type === "UNCLEAR" || item.outcome === "UNKNOWN") {
      needsConfirmation.push(item);
    } else if (item.outcome === "MET") {
      strengths.push(item);
    } else {
      gaps.push(item);
    }
  }

  const missingSkills = dedupeCanonicalSkills(
    gaps.filter((item) => item.kind === "SKILL").map((item) => item.value),
  );

  return {
    percent,
    statusLabel: percent === null ? "Chưa xác định" : `${percent}%`,
    assessedCount: summary.assessed,
    totalCount: items.length,
    strengths,
    gaps,
    needsConfirmation,
    missingSkills,
    items,
    formulaNote:
      percent === null
        ? "Mẫu số bằng 0 vì chưa có tiêu chí đủ thông tin để tính điểm; giữ trạng thái Chưa xác định thay vì gán 0%."
        : `Tính theo trọng số (Bắt buộc = 2, Ưu tiên = 1) trên ${summary.assessed}/${items.length} tiêu chí đủ thông tin. Tỷ lệ này là mức tham khảo, không phải xác suất trúng tuyển.`,
  };
}

export function evaluateCriteriaWithEvidence(
  profile: Evidence | null,
  requirements: Requirement[],
): CriterionEvaluationSummary {
  const items = new MatchingService().assess(profile, requirements);
  return classifyEvaluatedItems(items);
}
