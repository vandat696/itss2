import { normalize } from "@/shared/matching/JobMatchingRules";

export function newSkills(skills: string[], initialSkills: string[]) {
  const original = new Set(initialSkills.map(normalize));
  const unique = new Map(skills.map((skill) => [normalize(skill), skill]));
  return [...unique.entries()].filter(([key]) => key && !original.has(key)).map(([, skill]) => skill);
}

export function progressMetrics(skills: string[], initialSkills: string[], milestones: { status: string }[], cvCount: number) {
  const added = newSkills(skills, initialSkills).length;
  const completed = milestones.filter((item) => item.status === "COMPLETED").length;
  const progress = milestones.length ? Math.round(completed * 100 / milestones.length) : 0;
  return { added, completed, progress, cvUpdates: Math.max(0, cvCount - 1) };
}
