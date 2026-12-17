import { evaluateCriteriaWithEvidence } from "@/shared/matching/EvaluationSummary";
import type { Evidence, Requirement, Slot } from "@/shared/matching/JobMatchingRules";
import { evaluateScheduleCompatibility } from "@/shared/matching/ScheduleMatcher";
import type { JobRecommendationGroups, JobRecommendationItem } from "@/shared/career/CareerTypes";

export type RecommendableProfile = Evidence & {
  classSchedule: Slot[];
  weeklySessions: number | null;
};

export type RecommendableJob = {
  id: string;
  title: string;
  company: string;
  major: string;
  type: "INTERNSHIP" | "PART_TIME";
  schedule: string;
  sessionsPerWeek?: number | null;
  sample: boolean;
  confirmedAt: Date | null;
  requirements: Pick<Requirement, "id" | "kind" | "type" | "value" | "sourceText">[];
};

export function rankJobRecommendations(
  profile: RecommendableProfile | null,
  jobs: ReadonlyArray<RecommendableJob>,
): JobRecommendationGroups {
  const ranked: JobRecommendationItem[] = [];
  const undetermined: JobRecommendationItem[] = [];

  for (const job of jobs) {
    const evaluation = evaluateCriteriaWithEvidence(profile, job.requirements);
    const scheduleReport = evaluateScheduleCompatibility(profile, {
      requirements: job.requirements,
      sessionsPerWeek: job.sessionsPerWeek ?? null,
      schedule: job.schedule,
    });

    const reasons: string[] = [];
    if (evaluation.percent !== null) {
      reasons.push(
        `Đáp ứng ${evaluation.strengths.length}/${evaluation.assessedCount} tiêu chí đủ thông tin (${evaluation.totalCount} tiêu chí tổng).`,
      );
      if (evaluation.strengths.length > 0) {
        const matchedLabels = evaluation.strengths.slice(0, 3).map((item) => item.value);
        reasons.push(`Điểm khớp nổi bật: ${matchedLabels.join(", ")}.`);
      }
      if (evaluation.missingSkills.length > 0) {
        reasons.push(`Kỹ năng cần bổ sung: ${evaluation.missingSkills.slice(0, 3).join(", ")}.`);
      }
    } else {
      reasons.push(
        profile
          ? "Chưa có tiêu chí nào đủ thông tin để tính tỷ lệ phù hợp (không bị gán thành 0%)."
          : "Chưa có hồ sơ để đối chiếu — bạn vẫn có thể mở tin để xem yêu cầu hoặc nhập hồ sơ trước.",
      );
    }

    const item: JobRecommendationItem = {
      jobId: job.id,
      title: job.title,
      company: job.company,
      major: job.major,
      type: job.type,
      schedule: job.schedule,
      sample: job.sample,
      confirmedAt: job.confirmedAt,
      percent: evaluation.percent,
      assessedCount: evaluation.assessedCount,
      totalCount: evaluation.totalCount,
      reasons,
      missingSkills: evaluation.missingSkills,
      scheduleReport,
    };

    if (item.percent === null) {
      undetermined.push(item);
    } else {
      ranked.push(item);
    }
  }

  ranked.sort(
    (a, b) =>
      (b.percent as number) - (a.percent as number) ||
      b.assessedCount - a.assessedCount ||
      a.title.localeCompare(b.title, "vi"),
  );

  undetermined.sort((a, b) => a.title.localeCompare(b.title, "vi"));

  return { ranked, undetermined };
}
