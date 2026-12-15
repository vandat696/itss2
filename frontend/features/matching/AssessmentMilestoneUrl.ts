import type { Item } from "@/shared/matching/JobMatchingRules";

export function displayOutcome(item: Item) {
  return item.type === "UNCLEAR" ? "UNKNOWN" : item.outcome;
}

export function assessmentMilestoneParams(jobId: string, assessmentId: string, item?: Item) {
  const params = new URLSearchParams({ from: "match", job: jobId });
  params.set("assessment", assessmentId);
  if (item) {
    const clarify = displayOutcome(item) === "UNKNOWN";
    const title = `${clarify ? "Làm rõ" : "Bổ sung"}: ${item.value}`;
    params.set("title", title.slice(0, 160));
    params.set("type", clarify ? "CLARIFY" : item.kind === "SKILL" ? "SKILL" : "RESEARCH");
  }
  return params;
}

export function milestoneHref(jobId: string, assessmentId: string, item?: Item) {
  return `/journeys?${assessmentMilestoneParams(jobId, assessmentId, item)}`;
}
