import { describe, expect, it } from "vitest";
import { computeGrowthProgress } from "@/shared/journey/GrowthComparison";

describe("so sánh tiến bộ cá nhân so với mốc xuất phát (Task 18)", () => {
  it("chuẩn hóa kỹ năng khi so sánh với mốc gốc và gộp cả kỹ năng từ thành quả Timeline", () => {
    const summary = computeGrowthProgress({
      baseline: {
        skills: ["HTML", "React"],
        months: 0,
        createdAt: new Date("2026-12-06T09:00:00Z"),
      },
      currentProfile: {
        skills: ["HTML5", "ReactJS", "Git"],
        months: 3,
      },
      growthRecords: [
        { skillsGained: ["TypeScript", "react.js"] },
        { skillsGained: ["Docker"] },
      ],
      milestones: [
        { title: "Học TypeScript", status: "COMPLETED" },
        { title: "Làm dự án Docker", status: "OPEN" },
      ],
      unresolvedGapSkills: ["PostgreSQL", "TypeScript"],
    });

    expect(summary.hasBaseline).toBe(true);
    expect(summary.newlyAcquiredSkills).toEqual(["Git"]);
    expect(summary.practicedSkills).toEqual(["TypeScript", "Docker"]);
    expect(summary.monthsDelta).toBe(3);
    expect(summary.milestonesCompleted).toBe(1);
    expect(summary.milestonesTotal).toBe(2);
    expect(summary.milestoneCompletionPercent).toBe(50);
    expect(summary.nextImprovements.some((item) => item.includes("Làm dự án Docker"))).toBe(true);
    expect(summary.nextImprovements.some((item) => item.includes("PostgreSQL"))).toBe(true);
    // TypeScript was already acquired via growthRecords so it shouldn't remain as an unresolved gap!
    expect(summary.nextImprovements.some((item) => item.includes("TypeScript"))).toBe(false);
  });
});
