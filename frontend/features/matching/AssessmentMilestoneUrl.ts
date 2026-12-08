import type { Item } from "@/shared/matching/JobMatchingRules";

export function displayOutcome(item: Item) {
  return item.type === "UNCLEAR" ? "UNKNOWN" : item.outcome;
}

export function milestoneHref(jobId: string, assessmentId?: string, item?: Item) {
  const params = new URLSearchParams({ from: "match", job: jobId });
  if (assessmentId) params.set("assessment", assessmentId);
  if (item) {
    const clarify = displayOutcome(item) === "UNKNOWN";
    const title = `${clarify ? "Làm rõ" : "Bổ sung"}: ${item.value}`;
    params.set("title", title.slice(0, 160));
    params.set("type", clarify ? "CLARIFY" : item.kind === "SKILL" ? "SKILL" : "RESEARCH");
  }
  return `/milestones/new?${params}`;
}
