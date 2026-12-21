import { describe, expect, it } from "vitest";
import {
  buildProfileSyncFromMilestone,
  extractMilestoneSlots,
  mergeAvailabilitySlots,
} from "@/shared/profile/MilestoneProfileSync";
import { unpackEntries } from "@/shared/profile/ProfileEntries";

const baseProfile = {
  skills: ["Git", { name: "TypeScript", level: "Khá" }],
  availability: [{ day: 4, start: "13:30", end: "15:30" }],
  weeklySessions: 2,
  months: 3,
  major: "Công nghệ thông tin",
  experience: "",
  projects: "",
};

describe("MilestoneProfileSync", () => {
  it("extracts availability slots from criterion milestones and merges overlapping ranges", () => {
    expect(extractMilestoneSlots(["Thứ 4 · 13:30–17:30"])).toEqual([
      { day: 4, start: "13:30", end: "17:30" },
    ]);
    expect(extractMilestoneSlots(["Bổ sung · Chủ nhật · 08:00–12:00"])).toEqual([
      { day: 8, start: "08:00", end: "12:00" },
    ]);

    const merged = mergeAvailabilitySlots(
      [{ day: 4, start: "13:30", end: "15:30" }],
      [{ day: 4, start: "13:30", end: "17:30" }],
    );
    expect(merged).toEqual({
      changed: true,
      slots: [{ day: 4, start: "13:30", end: "17:30" }],
    });

    const alreadyCovered = mergeAvailabilitySlots(
      [{ day: 4, start: "13:00", end: "18:00" }],
      [{ day: 4, start: "13:30", end: "17:30" }],
    );
    expect(alreadyCovered.changed).toBe(false);
  });

  it("syncs availability from a completed availability research milestone into profile", () => {
    const result = buildProfileSyncFromMilestone(baseProfile, {
      title: "Bổ sung · Thứ 4 · 13:30–17:30",
      description: "Thứ 4 · 13:30–17:30",
      type: "RESEARCH",
      skills: [],
      experience: "",
      projects: "",
    });
    expect(result).toEqual({
      changed: true,
      patch: {
        availability: [{ day: 4, start: "13:30", end: "17:30" }],
      },
    });
  });

  it("syncs weekly sessions, experience months, major when blank, and skills/experience/projects", () => {
    const result = buildProfileSyncFromMilestone(
      { ...baseProfile, major: "", weeklySessions: 2, months: 3 },
      {
        title: "Bổ sung · 3 buổi mỗi tuần",
        description: "3 buổi mỗi tuần",
        type: "RESEARCH",
        skills: ["nodejs"],
        experience: "Hoàn thành bài thực hành API backend.",
        projects: "Mini REST API với Express.",
      },
    );
    expect(result.changed).toBe(true);
    expect(result.patch.weeklySessions).toBe(3);
    expect(result.patch.skills).toEqual(["Git", { name: "TypeScript", level: "Khá" }, "Node.js"]);
    expect(unpackEntries(result.patch.experience ?? "")).toEqual([
      {
        title: "Bổ sung · 3 buổi mỗi tuần",
        description: "Hoàn thành bài thực hành API backend.",
        category: "",
        git: "",
      },
    ]);
    expect(unpackEntries(result.patch.projects ?? "")).toEqual([
      {
        title: "Bổ sung · 3 buổi mỗi tuần",
        description: "Mini REST API với Express.",
        category: "",
        git: "",
      },
    ]);

    const majorSync = buildProfileSyncFromMilestone(
      { ...baseProfile, major: "" },
      {
        title: "Bổ sung · Tự động hóa",
        description: "Tự động hóa",
        type: "RESEARCH",
        skills: [],
        experience: "",
        projects: "",
      },
    );
    expect(majorSync).toEqual({ changed: true, patch: { major: "Tự động hóa" } });

    const monthsSync = buildProfileSyncFromMilestone(baseProfile, {
      title: "Bổ sung · 6 tháng kinh nghiệm",
      description: "6 tháng kinh nghiệm",
      type: "RESEARCH",
      skills: [],
      experience: "",
      projects: "",
    });
    expect(monthsSync).toEqual({ changed: true, patch: { months: 6 } });
  });

  it("does not auto-overwrite profile schedule from CLARIFY questions", () => {
    const result = buildProfileSyncFromMilestone(baseProfile, {
      title: "Làm rõ · Thứ 2 · 09:00–12:00",
      description: "Có thể xoay ca Thứ 2 09:00-12:00 trong tuần thi?",
      type: "CLARIFY",
      skills: [],
      experience: "",
      projects: "",
    });
    expect(result).toEqual({ changed: false, patch: {} });
  });
});
