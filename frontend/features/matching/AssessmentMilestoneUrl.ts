import type { Item } from "@/shared/matching/JobMatchingRules";

export function displayOutcome(item: Item) {
  return item.type === "UNCLEAR" ? "UNKNOWN" : item.outcome;
}

export function milestoneHref(jobId: string, assessmentId: string) {
  return `/jobs/${encodeURIComponent(jobId)}/goals?assessment=${encodeURIComponent(assessmentId)}`;
}
