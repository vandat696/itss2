import { z } from "zod";
import { canonicalSkill, dedupeCanonicalSkills, plainText } from "@/shared/matching/SkillDictionary";

export const proficiency = ["Cơ bản", "Khá", "Thành thạo"] as const;
const rating = z.object({ name: z.string().trim().min(1).max(160), level: z.enum(proficiency) });
export const ratingsSchema = z.array(rating).max(60);
export type Rating = z.infer<typeof rating>;
export const skillKey = (name: string) => plainText(canonicalSkill(name));

// Unrated skills retain the original string representation in the JSON column.
export function readSkills(value: unknown) {
  const entries: (string | Rating)[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    if (typeof item === "string") entries.push(item);
    else {
      const parsed = rating.safeParse(item);
      if (parsed.success) entries.push(parsed.data);
    }
  }
  return {
    skills: entries.map(entry => typeof entry === "string" ? entry : entry.name),
    skillRatings: entries.filter(entry => typeof entry !== "string"),
  };
}

export function ratedSkills(skills: string[], ratings: Rating[]) {
  const levels = new Map(ratings.map(item => [skillKey(item.name), item.level]));
  return skills.map(name => {
    const level = levels.get(skillKey(name));
    return level ? { name, level } : name;
  });
}

export function mergeCompletedSkills(rawProfileSkills: unknown, gainedSkills: readonly string[], maxSkills = 60) {
  const { skills: currentSkills, skillRatings } = readSkills(rawProfileSkills);
  const existingKeys = new Set(currentSkills.map(skillKey));
  const additions = dedupeCanonicalSkills([...gainedSkills]).filter((skill) => !existingKeys.has(skillKey(skill)));
  if (!additions.length) {
    return { changed: false as const, skills: ratedSkills(currentSkills, skillRatings), added: [] as string[] };
  }
  const merged = dedupeCanonicalSkills([...currentSkills, ...additions]).slice(0, maxSkills);
  const added = merged.filter((skill) => !existingKeys.has(skillKey(skill)));
  return {
    changed: added.length > 0,
    skills: ratedSkills(merged, skillRatings),
    added,
  };
}

type SkillSet = { skills: string[]; skillRatings?: Rating[] };

export function compareSkills(initial: SkillSet, current: SkillSet, gaps: string[]) {
  const before = new Set(initial.skills.map(skillKey));
  const currentNames = new Set(current.skills.map(skillKey));
  const levels = new Map(initial.skillRatings?.map(item => [skillKey(item.name), item.level]));
  const improved: { name: string; from: Rating["level"]; to: Rating["level"] }[] = [];
  const practice: string[] = [];
  for (const { name, level } of current.skillRatings ?? []) {
    const previous = levels.get(skillKey(name));
    if (previous && proficiency.indexOf(level) > proficiency.indexOf(previous)) improved.push({ name, from: previous, to: level });
    if (level === proficiency[0] || (previous && proficiency.indexOf(level) < proficiency.indexOf(previous))) {
      practice.push(name);
    }
  }
  return {
    improved,
    added: current.skills.filter(name => !before.has(skillKey(name))),
    develop: dedupeCanonicalSkills([...practice, ...gaps.filter(name => !currentNames.has(skillKey(name)))]),
  };
}
