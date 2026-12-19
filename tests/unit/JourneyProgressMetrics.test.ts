import { expect, it } from "vitest";
import { completeMilestone } from "@/shared/milestones/MilestoneRules";
import { progressMetrics, taskStatistics } from "@/backend/journey/JourneyProgressMetrics";

it("thống kê đúng 7 ngày theo giờ Việt Nam và chỉ tính nhiệm vụ đã nhận", () => {
  const task = {
    createdAt: new Date("2026-12-11T17:00:00Z"),
    learningDraft: { level: { jobTitle: "Dev", stage: "1", steps: ["React"], checked: [] } },
    dueDate: "2026-12-18",
    completedAt: null,
  };
  const stats = taskStatistics([
    task,
    { ...task, createdAt: new Date("2026-12-12T17:00:00Z"), dueDate: "2026-12-19" },
    { ...task, completedAt: new Date("2026-12-18T17:00:00Z") },
    { ...task, learningDraft: null },
  ], "2026-12-19");
  expect(stats).toMatchObject({ accepted: 3, completed: 1, active: 1, overdue: 1 });
  expect(stats.week).toHaveLength(7);
  expect(stats.week[0]).toEqual({ date: "2026-12-13", accepted: 1, completed: 0 });
  expect(stats.week[6]).toEqual({ date: "2026-12-19", accepted: 0, completed: 1 });
});

it("ghi nhận lần hoàn thành đầu và giữ ngày khi thực hiện lại", () => {
  const now = new Date("2026-11-10T12:00:00Z");
  const initial = completeMilestone(null, now);
  expect(initial).toEqual({ status: "COMPLETED", completedAt: now, recordCompletion: true });
  expect(completeMilestone(initial.completedAt, new Date("2026-11-11T12:00:00Z"))).toEqual({ ...initial, recordCompletion: false });
});
it("tính tiến độ theo cột mốc, kỹ năng và số lần thay CV", () => {
  expect(progressMetrics(["html", "React", "react"], ["HTML"], [{ status: "COMPLETED" }, { status: "OPEN" }], 2))
    .toEqual({ added: 1, completed: 1, progress: 50, cvUpdates: 1 });
  expect(progressMetrics([], [], [], 0)).toEqual({ added: 0, completed: 0, progress: 0, cvUpdates: 0 });
});
