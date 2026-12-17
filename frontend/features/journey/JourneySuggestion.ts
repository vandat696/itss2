import { findJourneyAssessment } from "@/backend/journey/CareerJourneyQueries";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";
import { milestoneTypes } from "@/shared/milestones/MilestoneRules";

export async function readJourneySuggestion(userId: string, raw: SearchParams) {
  const query = singleValues(raw, ["job", "assessment", "title", "type"]);
  if (!query.job || !query.assessment) return null;
  const assessment = await findJourneyAssessment(userId, query.job, query.assessment);
  if (!assessment) return null;

  const title = query.title?.slice(0, 160) || `Chuẩn bị cho ${assessment.job.title}`.slice(0, 160);
  const type = milestoneTypes.find((value) => value === query.type) ?? "RESEARCH";
  const params = new URLSearchParams({ from: "match", job: assessment.job.id, assessment: assessment.id, title, type });
  const resultHref = `/jobs/${encodeURIComponent(assessment.job.id)}/match?assessment=${encodeURIComponent(assessment.id)}`;
  return { title, params, resultHref };
}
