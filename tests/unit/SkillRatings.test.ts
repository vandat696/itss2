import { expect, it } from "vitest";
import { compareSkills, mergeCompletedSkills, ratedSkills, readSkills } from "@/shared/profile/SkillRatings";
import { defaultDeadline } from "@/shared/milestones/MilestoneRules";

it("distinguishes improved skills, newly listed skills and development needs", () => {
  const initial = readSkills(["Git", { name: "Python", level: "Cơ bản" }, { name: "SQL", level: "Thành thạo" }]);
  const current = readSkills(ratedSkills(["Python", "SQL", "React", "Git"], [
    { name: "python", level: "Khá" }, { name: "SQL", level: "Khá" },
    { name: "React", level: "Cơ bản" }, { name: "Git", level: "Khá" },
  ]));
  expect(compareSkills(initial, current, ["Python", "Docker", "Docker"])).toEqual({
    improved: [{ name: "Python", from: "Cơ bản", to: "Khá" }], added: ["React"], develop: ["SQL", "React", "Docker"],
  });
  expect(initial.skillRatings[0].level).toBe("Cơ bản");
});

it("merges newly completed milestone skills into profile without duplicating or losing ratings", () => {
  const result = mergeCompletedSkills(["Git", { name: "TypeScript", level: "Khá" }], ["nodejs", "Git"]);
  expect(result).toEqual({
    changed: true,
    added: ["Node.js"],
    skills: ["Git", { name: "TypeScript", level: "Khá" }, "Node.js"],
  });

  const duplicate = mergeCompletedSkills(["Git", "Node.js"], ["node.js"]);
  expect(duplicate.changed).toBe(false);
  expect(duplicate.added).toEqual([]);
});

it("uses the local calendar date for a seven-day deadline", () => {
  expect(defaultDeadline(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-08");
});
