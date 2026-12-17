import {
  canonicalMajor,
  canonicalSkill,
  dedupeCanonicalSkills,
  plainText,
} from "@/shared/matching/SkillDictionary";
import type { Evidence, Requirement, Slot } from "@/shared/matching/JobMatchingRules";

const slotTimePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function parseSlotLocal(value: string): Slot | null {
  const match = /^([2-8])\s+(\S+)-(\S+)$/.exec(value.trim());
  if (!match || !slotTimePattern.test(match[2]) || !slotTimePattern.test(match[3]) || match[2] >= match[3]) return null;
  return { day: Number(match[1]), start: match[2], end: match[3] };
}

export function normalizeSlotText(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  const compact = /^([2-8])\s+(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!compact) return trimmed;
  const candidate = `${compact[1]} ${compact[2].padStart(2, "0")}:${compact[3]}-${compact[4].padStart(2, "0")}:${compact[5]}`;
  return parseSlotLocal(candidate) ? candidate : trimmed;
}

export function normalizeExperienceValue(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) return String(Number(trimmed));
  const match = /^(\d+(?:[.,]\d+)?)\s*(thang|tháng|months?|nam|năm|years?)$/i.exec(trimmed);
  if (!match) return trimmed;
  const amount = Number(match[1].replace(",", ".")) * (/nam|năm|year/i.test(match[2]) ? 12 : 1);
  return Number.isInteger(amount) && amount >= 0 && amount <= 999 ? String(amount) : trimmed;
}

export function normalizeSlots(slots: Slot[]): Slot[] {
  const seen = new Set<string>();
  const valid: Slot[] = [];
  for (const slot of slots) {
    const formatted = normalizeSlotText(`${slot.day} ${slot.start}-${slot.end}`);
    const parsed = parseSlotLocal(formatted);
    if (!parsed) continue;
    const key = `${parsed.day}:${parsed.start}-${parsed.end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push(parsed);
  }
  return valid.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

export function normalizeEvidence(profile: Evidence | null): Evidence | null {
  if (!profile) return null;
  return {
    major: canonicalMajor(profile.major),
    skills: dedupeCanonicalSkills(profile.skills),
    months: profile.months,
    availability: normalizeSlots(profile.availability),
    weeklySessions: profile.weeklySessions ?? null,
  };
}

export function normalizeRequirement(requirement: Requirement): Requirement {
  switch (requirement.kind) {
    case "SKILL":
      return { ...requirement, value: canonicalSkill(requirement.value) };
    case "MAJOR":
      return { ...requirement, value: canonicalMajor(requirement.value) };
    case "EXPERIENCE":
      return { ...requirement, value: normalizeExperienceValue(requirement.value) };
    case "AVAILABILITY":
      return { ...requirement, value: normalizeSlotText(requirement.value) };
    case "SESSIONS":
      return { ...requirement, value: requirement.value.trim() };
    case "OTHER":
      return { ...requirement, value: requirement.value.trim() };
  }
}

const typePriority = { REQUIRED: 3, PREFERRED: 2, UNCLEAR: 1 } as const;

export function dedupeNormalizedRequirements(requirements: Requirement[]): Requirement[] {
  const map = new Map<string, Requirement>();
  for (const req of requirements) {
    const normalized = normalizeRequirement(req);
    const key = `${normalized.kind}:${plainText(normalized.value)}`;
    const existing = map.get(key);
    if (!existing || typePriority[normalized.type] > typePriority[existing.type]) {
      map.set(key, normalized);
    }
  }
  return [...map.values()];
}

export function skillMatches(profileSkill: string, requiredSkill: string): boolean {
  return plainText(canonicalSkill(profileSkill)) === plainText(canonicalSkill(requiredSkill));
}

export function majorMatches(profileMajor: string, requiredMajor: string): boolean {
  return plainText(canonicalMajor(profileMajor)) === plainText(canonicalMajor(requiredMajor));
}
