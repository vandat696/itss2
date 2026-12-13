import { normalize, requirementLabel, type Item, type Outcome } from "@/shared/matching/JobMatchingRules";
import type { AssessmentCriterionChange, AssessmentDiff } from "@/shared/career/CareerTypes";

export type ComparableAssessment = {
  id: string;
  percent: number | null;
  items: Item[];
  createdAt: Date;
  note?: string;
};

function effectiveOutcome(item: Item): Outcome {
  return item.type === "UNCLEAR" ? "UNKNOWN" : item.outcome;
}

function itemKey(item: Item): string {
  return `${item.kind}:${normalize(item.value)}`;
}

export function compareAssessments(
  previous: ComparableAssessment,
  current: ComparableAssessment,
): AssessmentDiff {
  const prevMap = new Map<string, Item>();
  for (const item of previous.items) prevMap.set(itemKey(item), item);

  const currMap = new Map<string, Item>();
  for (const item of current.items) currMap.set(itemKey(item), item);

  const newlyMet: AssessmentCriterionChange[] = [];
  const newlyGapped: AssessmentCriterionChange[] = [];
  const resolvedUnknowns: AssessmentCriterionChange[] = [];
  const otherChanges: AssessmentCriterionChange[] = [];

  for (const [key, currItem] of currMap) {
    const prevItem = prevMap.get(key);
    const currOut = effectiveOutcome(currItem);
    if (!prevItem) {
      const change: AssessmentCriterionChange = {
        id: currItem.id,
        label: requirementLabel(currItem),
        kind: currItem.kind,
        previous: "NEW",
        current: currOut,
      };
      if (currOut === "MET") newlyMet.push(change);
      else if (currOut === "GAP") newlyGapped.push(change);
      else otherChanges.push(change);
      continue;
    }

    const prevOut = effectiveOutcome(prevItem);
    if (prevOut === currOut) continue;

    const change: AssessmentCriterionChange = {
      id: currItem.id,
      label: requirementLabel(currItem),
      kind: currItem.kind,
      previous: prevOut,
      current: currOut,
    };

    if (prevOut === "UNKNOWN" && currOut !== "UNKNOWN") {
      resolvedUnknowns.push(change);
    }
    if (currOut === "MET") newlyMet.push(change);
    else if (currOut === "GAP") newlyGapped.push(change);
    else otherChanges.push(change);
  }

  for (const [key, prevItem] of prevMap) {
    if (!currMap.has(key)) {
      otherChanges.push({
        id: prevItem.id,
        label: requirementLabel(prevItem),
        kind: prevItem.kind,
        previous: effectiveOutcome(prevItem),
        current: "REMOVED",
      });
    }
  }

  const percentDelta =
    previous.percent !== null && current.percent !== null ? current.percent - previous.percent : null;

  let summary: string;
  if (percentDelta !== null) {
    const sign = percentDelta > 0 ? `+${percentDelta}%` : `${percentDelta}%`;
    summary =
      percentDelta === 0 && newlyMet.length === 0 && newlyGapped.length === 0 && otherChanges.length === 0
        ? "Không có thay đổi về trạng thái các tiêu chí giữa hai lần đối chiếu."
        : `Tỷ lệ phù hợp thay đổi ${sign} (${previous.percent}% → ${current.percent}%), với ${newlyMet.length} tiêu chí mới đáp ứng và ${resolvedUnknowns.length} mục chưa rõ được làm rõ.`;
  } else {
    summary = `So sánh hai bản đối chiếu (${previous.percent === null ? "Chưa xác định" : `${previous.percent}%`} → ${current.percent === null ? "Chưa xác định" : `${current.percent}%`}), ghi nhận ${newlyMet.length} tiêu chí mới đáp ứng.`;
  }

  return {
    previousId: previous.id,
    currentId: current.id,
    previousDate: previous.createdAt,
    currentDate: current.createdAt,
    previousPercent: previous.percent,
    currentPercent: current.percent,
    percentDelta,
    newlyMet,
    newlyGapped,
    resolvedUnknowns,
    otherChanges,
    summary,
  };
}
