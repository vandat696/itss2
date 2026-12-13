import { describe, expect, it } from "vitest";
import { evaluateCriteriaWithEvidence } from "@/shared/matching/EvaluationSummary";
import { rankJobRecommendations } from "@/shared/matching/JobRecommendation";
import { evaluateScheduleCompatibility } from "@/shared/matching/ScheduleMatcher";
import { extractSkillsFromText } from "@/shared/matching/SkillDictionary";
import { generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";

describe("kiểm thử các trường hợp biên: thiếu dữ liệu, ca sát giờ, alias và mục tiêu trùng (Task 21)", () => {
  it("thiếu dữ liệu hoặc kỹ năng chỉ chứa khoảng trắng không bị quy về 0% hoặc GAP", () => {
    const evaluation = evaluateCriteriaWithEvidence(
      { major: "   ", skills: ["  ", ""], months: null, availability: [] },
      [
        { id: "1", type: "REQUIRED", kind: "SKILL", value: "React" },
        { id: "2", type: "REQUIRED", kind: "EXPERIENCE", value: "6" },
        { id: "3", type: "REQUIRED", kind: "MAJOR", value: "Công nghệ thông tin" },
      ],
    );

    expect(evaluation.percent).toBeNull();
    expect(evaluation.statusLabel).toBe("Chưa xác định");
    expect(evaluation.gaps).toHaveLength(0);
    expect(evaluation.needsConfirmation).toHaveLength(3);
  });

  it("xử lý chính xác ca sát giờ cả hai đầu và cảnh báo thiếu giờ rảnh ngay cả khi đã có lịch học", () => {
    // Adjacent class before & after contiguous availability -> COMPATIBLE
    const adjacentOk = evaluateScheduleCompatibility(
      {
        classSchedule: [
          { day: 4, start: "07:00", end: "13:30" },
          { day: 4, start: "17:30", end: "19:30" },
        ],
        availability: [
          { day: 4, start: "13:30", end: "15:30" },
          { day: 4, start: "15:30", end: "17:30" },
        ],
        sessionsPerWeek: 3,
      },
      {
        requirements: [{ kind: "AVAILABILITY", type: "REQUIRED", value: "4 13:30-17:30" }],
        sessionsPerWeek: 3,
      },
    );
    expect(adjacentOk.status).toBe("COMPATIBLE");

    // Has classSchedule on another day, but availability is empty -> NEEDS_CONFIRMATION (not COMPATIBLE!)
    const missingAvailability = evaluateScheduleCompatibility(
      {
        classSchedule: [{ day: 3, start: "08:00", end: "10:00" }],
        availability: [],
        sessionsPerWeek: 3,
      },
      {
        requirements: [{ kind: "AVAILABILITY", type: "REQUIRED", value: "4 13:30-17:30" }],
        sessionsPerWeek: 3,
      },
    );
    expect(missingAvailability.status).toBe("NEEDS_CONFIRMATION");
    expect(missingAvailability.conflicts.some((c) => c.kind === "MISSING_SCHEDULE")).toBe(true);
  });

  it("nhận diện chính xác các kỹ năng có ký tự đặc biệt (C++, C#, .NET) và xếp hạng không ép null về 0%", () => {
    expect(extractSkillsFromText("Kinh nghiệm lập trình C++, C#, .NET và NodeJS.")).toEqual([
      "Node.js",
      "C++",
      "C#",
      ".NET",
    ]);

    const ranked = rankJobRecommendations(
      {
        major: "",
        skills: [],
        months: null,
        availability: [],
        classSchedule: [],
        sessionsPerWeek: null,
      },
      [
        {
          id: "j1",
          title: "Intern A",
          company: "Co A",
          major: "CNTT",
          type: "INTERNSHIP",
          schedule: "Thứ 2",
          sample: true,
          confirmedAt: null,
          requirements: [{ id: "r1", kind: "SKILL", type: "REQUIRED", value: "React" }],
        },
      ],
    );
    expect(ranked.ranked).toHaveLength(0);
    expect(ranked.undetermined).toHaveLength(1);
    expect(ranked.undetermined[0].percent).toBeNull();
  });

  it("phát hiện mục tiêu trùng kể cả khi dư nhiều khoảng trắng nội bộ hoặc khác chữ hoa/dấu", () => {
    const existing = [
      { title: "Học & thực hành nền tảng React", type: "SKILL", targetSkill: "React", jobId: "frontend-demo" },
    ];
    expect(
      isDuplicateMilestone(existing, {
        title: "Học   &   thực hành   nền tảng  react",
        type: "SKILL",
        targetSkill: "",
        jobId: "frontend-demo",
      }),
    ).toBe(true);

    const generated = generateGoalCandidates({
      jobId: "frontend-demo",
      jobTitle: "Thực tập sinh Frontend",
      items: [{ id: "1", kind: "SKILL", type: "REQUIRED", value: "ReactJS", outcome: "GAP" }],
    });
    expect(generated.candidates.some((c) => isDuplicateMilestone(existing, c))).toBe(true);
  });
});
