import { describe, expect, it } from "vitest";
import { evaluateCriteriaWithEvidence } from "@/shared/matching/EvaluationSummary";
import type { Evidence, Requirement } from "@/shared/matching/JobMatchingRules";

describe("đánh giá độ phù hợp theo tiêu chí kèm căn cứ và xử lý mẫu số 0", () => {
  const requirements: Requirement[] = [
    { id: "r1", type: "REQUIRED", kind: "SKILL", value: "HTML", sourceText: "- Nắm vững HTML" },
    { id: "r2", type: "REQUIRED", kind: "SKILL", value: "React", sourceText: "- Thành thạo React" },
    { id: "r3", type: "PREFERRED", kind: "SKILL", value: "TypeScript", sourceText: "- Ưu tiên TypeScript" },
    { id: "r4", type: "UNCLEAR", kind: "OTHER", value: "Làm việc từ xa tuần thi?", sourceText: "- Trao đổi tuần thi" },
  ];

  it("phân loại 3 trạng thái, tính % trọng số và trích xuất điểm mạnh + kỹ năng còn thiếu kèm căn cứ", () => {
    const profile: Evidence = {
      major: "Công nghệ thông tin",
      skills: ["HTML5", "Git"],
      months: 3,
      availability: [],
    };
    const result = evaluateCriteriaWithEvidence(profile, requirements);
    expect(result.percent).toBe(40); // 2 / (2 + 2 + 1) = 40%
    expect(result.statusLabel).toBe("40%");
    expect(result.assessedCount).toBe(3);
    expect(result.totalCount).toBe(4);
    expect(result.strengths.map((i) => i.value)).toEqual(["HTML"]);
    expect(result.gaps.map((i) => i.value)).toEqual(["React", "TypeScript"]);
    expect(result.needsConfirmation.map((i) => i.value)).toEqual(["Làm việc từ xa tuần thi?"]);
    expect(result.missingSkills).toEqual(["React", "TypeScript"]);
    expect(result.strengths[0].sourceText).toBe("- Nắm vững HTML");
    expect(result.strengths[0].evidence).toContain("HTML");
  });

  it("trả về null ('Chưa xác định') thay vì 0% khi mẫu số bằng 0", () => {
    const result = evaluateCriteriaWithEvidence(null, requirements);
    expect(result.percent).toBeNull();
    expect(result.statusLabel).toBe("Chưa xác định");
    expect(result.assessedCount).toBe(0);
    expect(result.needsConfirmation).toHaveLength(4);
    expect(result.formulaNote).toContain("Chưa xác định");
  });
});
