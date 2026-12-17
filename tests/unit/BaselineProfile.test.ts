import { describe, expect, it } from "vitest";
import { resolveImmutableBaseline } from "@/shared/profile/BaselineProfileRules";
import type { BaselineSnapshotData, UnifiedProfileInput } from "@/shared/career/CareerTypes";

describe("lưu mốc xuất phát hồ sơ ban đầu bất biến", () => {
  const initialInput: UnifiedProfileInput = {
    major: "Công nghệ thông tin",
    year: "Năm 3",
    skills: ["HTML5", "ReactJS", "React"],
    experience: "Chưa đi làm thực tế",
    months: 0,
    projects: "Bài tập lớn môn web",
    availability: [{ day: 2, start: "09:00", end: "12:00" }],
    classSchedule: [],
    weeklySessions: 3,
  };

  it("tạo đúng 1 mốc xuất phát ban đầu kể cả khi người dùng chưa có CV", () => {
    const createdAt = new Date("2026-12-06T10:00:00Z");
    const resolution = resolveImmutableBaseline(null, "student-plan-b", initialInput, false, createdAt);
    expect(resolution.action).toBe("CREATE");
    if (resolution.action === "CREATE") {
      expect(resolution.data.hasCv).toBe(false);
      expect(resolution.data.createdAt).toEqual(createdAt);
      expect(resolution.data.skills).toEqual(["HTML", "React"]);
      expect(resolution.data.months).toBe(0);
    }
  });

  it("không bao giờ ghi đè mốc xuất phát khi hồ sơ cập nhật thêm kỹ năng hoặc tải CV sau đó", () => {
    const existing: BaselineSnapshotData = {
      id: "base-1",
      profileId: "student-plan-b",
      major: "Công nghệ thông tin",
      year: "Năm 3",
      skills: ["HTML"],
      experience: "Chưa có",
      months: 0,
      projects: "",
      availability: [],
      classSchedule: [],
      weeklySessions: 2,
      hasCv: false,
      createdAt: new Date("2026-12-06T10:00:00Z"),
    };

    const updatedInput: UnifiedProfileInput = {
      ...initialInput,
      skills: ["HTML", "React", "TypeScript", "Node.js"],
      months: 6,
      experience: "Thực tập tại công ty phần mềm",
    };

    const resolution = resolveImmutableBaseline(
      existing,
      "student-plan-b",
      updatedInput,
      true,
      new Date("2026-12-10T10:00:00Z"),
    );
    expect(resolution.action).toBe("KEEP");
    if (resolution.action === "KEEP") {
      expect(resolution.baseline.skills).toEqual(["HTML"]);
      expect(resolution.baseline.months).toBe(0);
      expect(resolution.baseline.hasCv).toBe(false);
      expect(resolution.baseline.createdAt.toISOString()).toBe("2026-12-06T10:00:00.000Z");
    }
  });
});
