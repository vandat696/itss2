import { describe, expect, it } from "vitest";
import { commonDemoJobs } from "@/shared/jobs/CommonDemoJobs";
import { rankJobRecommendations, type RecommendableJob, type RecommendableProfile } from "@/shared/matching/JobRecommendation";

const sampleJobs: RecommendableJob[] = commonDemoJobs.map((job) => ({
  id: job.id,
  title: job.title,
  company: job.company,
  major: job.major,
  type: job.type,
  schedule: job.schedule,
  sessionsPerWeek: job.sessionsPerWeek,
  sample: true,
  confirmedAt: null,
  requirements: job.criteria.map(([type, kind, value, sourceText], idx) => ({
    id: `${job.id}-${idx}`,
    type,
    kind,
    value,
    sourceText,
  })),
}));

describe("xếp hạng gợi ý 5 JD mẫu theo mức độ phù hợp (Phương án B)", () => {
  it("sắp xếp JD có điểm giảm dần, hiển thị lý do phù hợp và cảnh báo xung đột lịch riêng", () => {
    const profile: RecommendableProfile = {
      major: "Công nghệ thông tin",
      skills: ["HTML", "ReactJS", "Git"],
      months: 0,
      availability: [{ day: 2, start: "09:00", end: "12:00" }],
      classSchedule: [{ day: 2, start: "09:30", end: "11:00" }],
      sessionsPerWeek: 2,
    };

    const result = rankJobRecommendations(profile, sampleJobs);
    expect(result.ranked.length).toBe(5);
    expect(result.undetermined).toHaveLength(0);
    expect(result.ranked[0].jobId).toBe("frontend-demo");
    expect(result.ranked[0].percent).toBe(100);
    expect(result.ranked[0].scheduleReport.status).toBe("CONFLICT");
    expect(result.ranked[0].reasons.length).toBeGreaterThan(0);

    for (let i = 1; i < result.ranked.length; i += 1) {
      expect((result.ranked[i - 1].percent ?? -1)).toBeGreaterThanOrEqual(result.ranked[i].percent ?? -1);
    }
  });

  it("tách riêng nhóm 'Chưa xác định' (null) và không gán thành 0%", () => {
    const undeterminedOnlyJob: RecommendableJob = {
      id: "unclear-job",
      title: "Thực tập sinh Nghiên cứu",
      company: "Lab X",
      major: "Khác",
      type: "INTERNSHIP",
      schedule: "Trao đổi",
      sessionsPerWeek: null,
      sample: false,
      confirmedAt: null,
      requirements: [{ id: "u1", type: "UNCLEAR", kind: "OTHER", value: "Điều kiện trao đổi khi phỏng vấn" }],
    };

    const profile: RecommendableProfile = {
      major: "Công nghệ thông tin",
      skills: ["HTML"],
      months: 0,
      availability: [],
      classSchedule: [],
      sessionsPerWeek: 3,
    };

    const result = rankJobRecommendations(profile, [sampleJobs[1], undeterminedOnlyJob]);
    expect(result.ranked.map((j) => j.jobId)).toEqual(["ict-demo"]);
    expect(result.ranked[0].percent).toBe(0);
    expect(result.undetermined.map((j) => j.jobId)).toEqual(["unclear-job"]);
    expect(result.undetermined[0].percent).toBeNull();
  });
});
