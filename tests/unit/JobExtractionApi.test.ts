import { describe, expect, it } from "vitest";
import { extractStructuredJd } from "@/shared/jobs/JobRequirementExtraction";

describe("API trích xuất và cấu trúc hóa điều kiện JD", () => {
  it("phân loại rõ yêu cầu bắt buộc, ưu tiên, lịch làm việc và số buổi/tuần", () => {
    const jd = `
      Yêu cầu bắt buộc:
      - Thành thạo HTML, CSS và Git
      - Làm việc Thứ 2 09:00-12:00 (tối thiểu 3 buổi/tuần)
      Ưu tiên:
      - Biết React
    `;
    const result = extractStructuredJd(jd, "https://example.com/jobs/fe");
    expect(result.sourceUrl).toBe("https://example.com/jobs/fe");
    expect(result.sessionsPerWeek).toBe(3);
    expect(result.required.map((item) => item.value)).toEqual(["HTML", "CSS", "Git"]);
    expect(result.preferred.map((item) => item.value)).toEqual(["React"]);
    expect(result.schedule.map((item) => item.value)).toEqual(["2 09:00-12:00"]);
    expect(result.required[0].sourceText).toContain("Thành thạo HTML");
  });

  it("đánh dấu 'cần xác nhận' kèm đoạn trích gốc cho câu gộp bắt buộc/ưu tiên hoặc thiếu lịch", () => {
    const jd = `
      Yêu cầu:
      - Bắt buộc biết SQL, ưu tiên có kinh nghiệm Python
      - Lịch làm việc trao đổi theo lịch học
    `;
    const result = extractStructuredJd(jd);
    expect(result.needsConfirmation).toHaveLength(2);
    expect(result.needsConfirmation[0].type).toBe("UNCLEAR");
    expect(result.needsConfirmation[0].sourceText).toContain("Bắt buộc biết SQL");
    expect(result.needsConfirmation[1].kind).toBe("AVAILABILITY");
    expect(result.needsConfirmation[1].type).toBe("UNCLEAR");
    expect(result.warnings.some((warning) => warning.includes("Cần xác nhận"))).toBe(true);
  });
});
