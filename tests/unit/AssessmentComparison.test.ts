import { describe, expect, it } from "vitest";
import { compareAssessments } from "@/shared/matching/AssessmentComparison";

describe("so sánh lịch sử giữa hai lần đối chiếu", () => {
  it("tính chênh lệch % và liệt kê tiêu chí mới đáp ứng / mục chưa rõ đã làm rõ", () => {
    const first = {
      id: "a1",
      percent: 50,
      createdAt: new Date("2026-12-08T10:00:00Z"),
      items: [
        { id: "1", kind: "SKILL" as const, type: "REQUIRED" as const, value: "HTML", outcome: "MET" as const },
        { id: "2", kind: "SKILL" as const, type: "REQUIRED" as const, value: "React", outcome: "GAP" as const },
        { id: "3", kind: "OTHER" as const, type: "UNCLEAR" as const, value: "Làm từ xa tuần thi?", outcome: "UNKNOWN" as const },
      ],
    };
    const second = {
      id: "a2",
      percent: 100,
      createdAt: new Date("2026-12-09T10:00:00Z"),
      items: [
        { id: "1", kind: "SKILL" as const, type: "REQUIRED" as const, value: "HTML", outcome: "MET" as const },
        { id: "2", kind: "SKILL" as const, type: "REQUIRED" as const, value: "React", outcome: "MET" as const },
        { id: "3", kind: "OTHER" as const, type: "PREFERRED" as const, value: "Làm từ xa tuần thi?", outcome: "MET" as const },
      ],
    };

    const diff = compareAssessments(first, second);
    expect(diff.percentDelta).toBe(50);
    expect(diff.newlyMet.map((c) => c.label)).toEqual(["React", "Làm từ xa tuần thi?"]);
    expect(diff.resolvedUnknowns.map((c) => c.label)).toEqual(["Làm từ xa tuần thi?"]);
    expect(diff.newlyGapped).toHaveLength(0);
    expect(diff.summary).toContain("+50%");
  });

  it("giữ percentDelta = null nếu một trong hai bản đối chiếu chưa xác định", () => {
    const diff = compareAssessments(
      { id: "a1", percent: null, createdAt: new Date("2026-12-08T10:00:00Z"), items: [] },
      {
        id: "a2",
        percent: 100,
        createdAt: new Date("2026-12-09T10:00:00Z"),
        items: [{ id: "1", kind: "SKILL", type: "REQUIRED", value: "HTML", outcome: "MET" }],
      },
    );
    expect(diff.percentDelta).toBeNull();
    expect(diff.summary).toContain("Chưa xác định");
  });
});
