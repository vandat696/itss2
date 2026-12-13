import { describe, expect, it } from "vitest";
import { evaluateScheduleCompatibility, slotsOverlap } from "@/shared/matching/ScheduleMatcher";

describe("kiểm tra tương thích lịch học, giờ rảnh và ca làm việc", () => {
  it("không báo trùng lịch khi ca làm việc và lịch học sát giờ nhau", () => {
    expect(slotsOverlap({ day: 2, start: "07:00", end: "09:00" }, { day: 2, start: "09:00", end: "12:00" })).toBe(false);
    expect(slotsOverlap({ day: 2, start: "09:00", end: "12:00" }, { day: 2, start: "12:00", end: "14:00" })).toBe(false);
    expect(slotsOverlap({ day: 2, start: "08:00", end: "09:01" }, { day: 2, start: "09:00", end: "12:00" })).toBe(true);

    const report = evaluateScheduleCompatibility(
      {
        classSchedule: [
          { day: 2, start: "07:00", end: "09:00" },
          { day: 2, start: "12:00", end: "14:00" },
        ],
        availability: [{ day: 2, start: "09:00", end: "12:00" }],
        sessionsPerWeek: 3,
      },
      {
        requirements: [{ kind: "AVAILABILITY", type: "REQUIRED", value: "2 09:00-12:00" }],
        sessionsPerWeek: 3,
      },
    );
    expect(report.status).toBe("COMPATIBLE");
    expect(report.conflicts).toHaveLength(0);
  });

  it("cảnh báo rõ xung đột khi trùng lịch học hoặc thiếu số buổi yêu cầu", () => {
    const report = evaluateScheduleCompatibility(
      {
        classSchedule: [{ day: 2, start: "08:30", end: "10:30" }],
        availability: [{ day: 2, start: "09:00", end: "12:00" }],
        sessionsPerWeek: 2,
      },
      {
        requirements: [{ kind: "AVAILABILITY", type: "REQUIRED", value: "2 09:00-12:00" }],
        sessionsPerWeek: 4,
      },
    );
    expect(report.status).toBe("CONFLICT");
    expect(report.conflicts.some((c) => c.kind === "CLASS_OVERLAP" && c.reason.includes("trùng với lịch học"))).toBe(true);
    expect(report.conflicts.some((c) => c.kind === "INSUFFICIENT_SESSIONS" && c.reason.includes("4 buổi/tuần"))).toBe(true);
  });

  it("đánh dấu 'cần xác nhận' khi thiếu thông tin lịch của hồ sơ hoặc JD linh hoạt", () => {
    const missingProfile = evaluateScheduleCompatibility(null, {
      requirements: [{ kind: "AVAILABILITY", type: "REQUIRED", value: "2 09:00-12:00" }],
    });
    expect(missingProfile.status).toBe("NEEDS_CONFIRMATION");

    const flexibleJob = evaluateScheduleCompatibility(
      {
        classSchedule: [],
        availability: [{ day: 2, start: "09:00", end: "12:00" }],
        sessionsPerWeek: 3,
      },
      {
        requirements: [{ kind: "AVAILABILITY", type: "UNCLEAR", value: "Trao đổi linh hoạt" }],
        schedule: "Trao đổi theo lịch học",
      },
    );
    expect(flexibleJob.status).toBe("NEEDS_CONFIRMATION");
  });
});
