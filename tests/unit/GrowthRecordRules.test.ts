import { describe, expect, it } from "vitest";
import { growthRecordSchema, sortGrowthRecordsByDate } from "@/shared/journey/GrowthRecordRules";

describe("quy tắc ghi nhận thành quả và sắp xếp Timeline phát triển", () => {
  it("kiểm tra trường bắt buộc, chuẩn hóa kỹ năng và xác thực URL minh chứng", () => {
    const valid = growthRecordSchema.safeParse({
      title: "Hoàn thành mini-project React",
      knowledge: "Hiểu rõ component state, props và hooks cơ bản.",
      skillsGained: ["ReactJS", "React", "TypeScript"],
      experienceGained: "Tự dựng giao diện responsive.",
      evidenceUrl: "https://github.com/student/react-demo",
      achievedOn: "2026-12-10",
      jobId: "frontend-demo",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.skillsGained).toEqual(["React", "TypeScript"]);
      expect(valid.data.evidenceUrl).toBe("https://github.com/student/react-demo");
    }

    expect(
      growthRecordSchema.safeParse({
        title: "Demo",
        knowledge: "",
        skillsGained: [],
        evidenceUrl: "",
        achievedOn: "2026-12-10",
      }).success,
    ).toBe(false);

    expect(
      growthRecordSchema.safeParse({
        title: "Demo",
        knowledge: "Kiến thức",
        skillsGained: [],
        evidenceUrl: "ftp://invalid-url",
        achievedOn: "2026-12-10",
      }).success,
    ).toBe(false);
  });

  it("sắp xếp các bản ghi thành quả trên timeline theo ngày thực hiện mới nhất trước", () => {
    const sorted = sortGrowthRecordsByDate([
      { id: "1", achievedOn: "2026-12-05", createdAt: new Date("2026-12-05T10:00:00Z") },
      { id: "2", achievedOn: "2026-12-10", createdAt: new Date("2026-12-10T08:00:00Z") },
      { id: "3", achievedOn: "2026-12-08", createdAt: new Date("2026-12-08T12:00:00Z") },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["2", "3", "1"]);
  });
});
