import { describe, expect, it } from "vitest";
import { parseOptionalNonNegativeInt, validateProfileDraft } from "@/shared/profile/ProfileValidation";

describe("kiểm tra dữ liệu hồ sơ Phương án B", () => {
  const base = {
    major: "Công nghệ thông tin",
    year: "Năm 3",
    skills: ["HTML", "React"],
    experience: "Thực tập tại câu lạc bộ",
    projects: "Website quản lý sự kiện",
    months: 3,
    sessionsPerWeek: 4,
    availability: [{ day: 2, start: "09:00", end: "12:00" }],
    classSchedule: [{ day: 2, start: "07:00", end: "09:00" }],
  };

  it("chấp nhận hồ sơ nhập tay đầy đủ hợp lệ kể cả khi không có CV", () => {
    const result = validateProfileDraft(base);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sessionsPerWeek).toBe(4);
      expect(result.data.classSchedule).toHaveLength(1);
    }
  });

  it("bắt buộc nhập chuyên ngành và kiểm tra biên số buổi từ 0 đến 7", () => {
    expect(validateProfileDraft({ ...base, major: "   " }).ok).toBe(false);
    expect(validateProfileDraft({ ...base, sessionsPerWeek: 0 }).ok).toBe(true);
    expect(validateProfileDraft({ ...base, sessionsPerWeek: 7 }).ok).toBe(true);
    expect(validateProfileDraft({ ...base, sessionsPerWeek: -1 }).ok).toBe(false);
    expect(validateProfileDraft({ ...base, sessionsPerWeek: 8 }).ok).toBe(false);
  });

  it("chặn khung giờ không hợp lệ cho cả lịch học và giờ rảnh", () => {
    expect(validateProfileDraft({ ...base, availability: [{ day: 2, start: "12:00", end: "09:00" }] }).ok).toBe(false);
    expect(validateProfileDraft({ ...base, classSchedule: [{ day: 2, start: "10:00", end: "10:00" }] }).ok).toBe(false);
    expect(validateProfileDraft({ ...base, classSchedule: [{ day: 9, start: "08:00", end: "10:00" }] }).ok).toBe(false);
  });

  it("chuyển đổi số nguyên tùy chọn an toàn", () => {
    expect(parseOptionalNonNegativeInt("")).toBeNull();
    expect(parseOptionalNonNegativeInt("5")).toBe(5);
    expect(Number.isNaN(parseOptionalNonNegativeInt("3.5"))).toBe(true);
  });
});
