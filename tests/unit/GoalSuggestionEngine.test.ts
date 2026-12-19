import { describe, expect, it } from "vitest";
import { criterionGoal, generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import type { Item } from "@/shared/matching/JobMatchingRules";

it("chỉ tạo nhiệm vụ cho tiêu chí còn thiếu hoặc cần xác nhận", () => {
  const item: Item = { id: "1", kind: "SKILL", type: "REQUIRED", value: "React", outcome: "GAP" };
  expect(criterionGoal("job", "Dev", item)).toMatchObject({ type: "SKILL", targetSkill: "React" });
  expect(criterionGoal("job", "Dev", { ...item, outcome: "MET" })).toBeNull();
  const task = criterionGoal("job", "Dev", { ...item, type: "UNCLEAR", outcome: "UNKNOWN" });
  expect(task).toMatchObject({ type: "CLARIFY", targetSkill: "" });
  expect(criterionGoal("job", "Dev", { ...item, kind: "SESSIONS", value: "3" }))
    .toMatchObject({ type: "RESEARCH", title: "Bổ sung · 3 buổi mỗi tuần" });
});

describe("bộ sinh gợi ý cột mốc từ kỹ năng còn thiếu (Phương án B)", () => {
  it("sinh một bài học cho mỗi kỹ năng thiếu kèm lý do + tiêu chí hoàn thành", () => {
    const items: Item[] = [
      { id: "1", kind: "SKILL", type: "REQUIRED", value: "React", outcome: "GAP" },
      { id: "2", kind: "SKILL", type: "PREFERRED", value: "ReactJS", outcome: "GAP" },
      { id: "3", kind: "SKILL", type: "REQUIRED", value: "HTML", outcome: "MET" },
      { id: "4", kind: "OTHER", type: "UNCLEAR", value: "Làm từ xa tuần thi?", outcome: "UNKNOWN" },
    ];

    const result = generateGoalCandidates({
      jobId: "frontend-demo",
      jobTitle: "Thực tập sinh Frontend",
      items,
      today: "2026-12-10",
    });

    expect(result.missingSkills).toEqual(["React"]);
    expect(result.candidates.map((c) => c.type)).toEqual(["SKILL"]);
    for (const candidate of result.candidates) {
      expect(candidate.rationale.length).toBeGreaterThan(10);
      expect(candidate.completionCriteria.length).toBeGreaterThan(10);
      expect(candidate.suggestedDueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(result.emptyReason).toBeNull();
  });

  it("hỗ trợ fallback thủ công khi không có gợi ý và phát hiện trùng lặp mục tiêu", () => {
    const noGap = generateGoalCandidates({
      jobId: "frontend-demo",
      jobTitle: "Thực tập sinh Frontend",
      items: [{ id: "1", kind: "SKILL", type: "REQUIRED", value: "HTML", outcome: "MET" }],
    });
    expect(noGap.candidates).toHaveLength(0);
    expect(noGap.emptyReason).toContain("chưa có kỹ năng");

    const existing = [
      { title: "Học & thực hành nền tảng React", type: "SKILL", targetSkill: "React", jobId: "frontend-demo" },
    ];
    expect(
      isDuplicateMilestone(existing, {
        title: "  học & thực hành nền tảng react ",
        type: "SKILL",
        targetSkill: "React",
        jobId: "frontend-demo",
      }),
    ).toBe(true);
    expect(
      isDuplicateMilestone(existing, {
        title: "Tự học ReactJS nâng cao",
        type: "SKILL",
        targetSkill: "ReactJS",
        jobId: "frontend-demo",
      }),
    ).toBe(true);
    expect(
      isDuplicateMilestone(existing, {
        title: "Làm mini-project áp dụng React",
        type: "PROJECT",
        targetSkill: "React",
        jobId: "frontend-demo",
      }),
    ).toBe(false);
  });
});
