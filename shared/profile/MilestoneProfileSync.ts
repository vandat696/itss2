import { coversSlot, parseSlot, type Slot } from "@/shared/matching/JobMatchingRules";
import { majorDictionary, plainText } from "@/shared/matching/SkillDictionary";
import { normalizeSlots } from "@/shared/matching/SkillNormalizer";
import { blankEntry, packEntries, unpackEntries } from "@/shared/profile/ProfileEntries";
import { mergeCompletedSkills } from "@/shared/profile/SkillRatings";

const MAX_AVAILABILITY_SLOTS = 28;
const MAX_WEEKLY_SESSIONS = 7;
const MAX_EXPERIENCE_MONTHS = 600;

const weekdaySlotPattern =
  /(?:thứ|thu)\s*([2-7])(?:\s*[·,:\-–]?\s*)(\d{1,2})(?::|h)(\d{2})\s*(?:[-–—~]|->|→|đến)\s*(\d{1,2})(?::|h)(\d{2})/giu;
const sundaySlotPattern =
  /(?:chủ\s*nhật|chu\s*nhat|\bcn\b)(?:\s*[·,:\-–]?\s*)(\d{1,2})(?::|h)(\d{2})\s*(?:[-–—~]|->|→|đến)\s*(\d{1,2})(?::|h)(\d{2})/giu;
const compactSlotPattern = /(?:^|\s)([2-8])\s+(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})(?=$|\s|[.,;)])/gu;
const sessionsPattern = /(\d+)\s*buổi\s*(?:mỗi\s*tuần|\/\s*tuần)/iu;
const monthsPattern = /(\d+)\s*tháng\s*kinh\s*nghiệm/iu;

function toSlot(day: number, startHour: string, startMin: string, endHour: string, endMin: string): Slot | null {
  return parseSlot(
    `${day} ${startHour.padStart(2, "0")}:${startMin.padStart(2, "0")}-${endHour.padStart(2, "0")}:${endMin.padStart(2, "0")}`,
  );
}

export function extractMilestoneSlots(texts: readonly string[]): Slot[] {
  const found: Slot[] = [];
  for (const raw of texts) {
    if (!raw?.trim()) continue;
    for (const match of raw.matchAll(weekdaySlotPattern)) {
      const slot = toSlot(Number(match[1]), match[2], match[3], match[4], match[5]);
      if (slot) found.push(slot);
    }
    for (const match of raw.matchAll(sundaySlotPattern)) {
      const slot = toSlot(8, match[1], match[2], match[3], match[4]);
      if (slot) found.push(slot);
    }
    for (const match of raw.matchAll(compactSlotPattern)) {
      const slot = toSlot(Number(match[1]), match[2], match[3], match[4], match[5]);
      if (slot) found.push(slot);
    }
  }
  return normalizeSlots(found);
}

export function mergeAvailabilitySlots(
  existing: readonly Slot[],
  additions: readonly Slot[],
  maxSlots = MAX_AVAILABILITY_SLOTS,
): { changed: boolean; slots: Slot[] } {
  const current = normalizeSlots([...existing]);
  const incoming = normalizeSlots([...additions]);
  if (!incoming.length) return { changed: false, slots: current };
  if (incoming.every((slot) => coversSlot(current, slot))) {
    return { changed: false, slots: current };
  }

  const combined = normalizeSlots([...current, ...incoming]);
  const merged: Slot[] = [];
  for (const slot of combined) {
    const prev = merged[merged.length - 1];
    if (prev && prev.day === slot.day && slot.start <= prev.end) {
      if (slot.end > prev.end) prev.end = slot.end;
    } else {
      merged.push({ ...slot });
    }
  }
  const capped = merged.slice(0, maxSlots);
  const changed =
    capped.length !== current.length ||
    capped.some((slot, index) => {
      const prev = current[index];
      return !prev || prev.day !== slot.day || prev.start !== slot.start || prev.end !== slot.end;
    });
  return { changed, slots: capped };
}

export function extractMilestoneSessions(texts: readonly string[]): number | null {
  let maxSessions: number | null = null;
  for (const raw of texts) {
    if (!raw?.trim()) continue;
    const match = sessionsPattern.exec(raw);
    if (!match) continue;
    const count = Number(match[1]);
    if (Number.isInteger(count) && count >= 1 && count <= MAX_WEEKLY_SESSIONS) {
      maxSessions = maxSessions === null ? count : Math.max(maxSessions, count);
    }
  }
  return maxSessions;
}

export function extractMilestoneMonths(texts: readonly string[]): number | null {
  let maxMonths: number | null = null;
  for (const raw of texts) {
    if (!raw?.trim()) continue;
    const match = monthsPattern.exec(raw);
    if (!match) continue;
    const months = Number(match[1]);
    if (Number.isInteger(months) && months >= 0 && months <= MAX_EXPERIENCE_MONTHS) {
      maxMonths = maxMonths === null ? months : Math.max(maxMonths, months);
    }
  }
  return maxMonths;
}

export function extractMilestoneMajor(texts: readonly string[]): string | null {
  for (const raw of texts) {
    const candidate = raw
      .trim()
      .replace(/^(?:bổ sung|làm rõ)\s*[·:\-–]\s*/iu, "")
      .trim();
    if (!candidate) continue;
    const key = plainText(candidate);
    const matched = majorDictionary.find(
      (entry) => plainText(entry.canonical) === key || entry.aliases.some((alias) => plainText(alias) === key),
    );
    if (matched) return matched.canonical;
  }
  return null;
}

function appendProfileEntry(rawExisting: string, title: string, description: string): { changed: boolean; value: string } {
  const cleanDescription = description.trim();
  if (!cleanDescription) return { changed: false, value: rawExisting };
  const existing = unpackEntries(rawExisting);
  const targetKey = plainText(cleanDescription);
  const alreadyPresent = existing.some((entry) => {
    const entryKey = plainText(entry.description);
    return entryKey === targetKey || (targetKey.length >= 12 && entryKey.includes(targetKey));
  });
  if (alreadyPresent) return { changed: false, value: rawExisting };

  const cleanTitle = title.trim().slice(0, 160);
  const next = [...existing, { ...blankEntry, title: cleanTitle, description: cleanDescription }];
  return { changed: true, value: packEntries(next) };
}

export type ProfileSyncTarget = {
  skills: unknown;
  availability: Slot[];
  weeklySessions: number | null;
  months: number | null;
  major: string;
  experience: string;
  projects: string;
};

export type CompletedMilestoneSyncInput = {
  title: string;
  description: string;
  type: string;
  skills: readonly string[];
  experience: string;
  projects: string;
};

export type ProfileSyncPatch = {
  skills?: ReturnType<typeof mergeCompletedSkills>["skills"];
  availability?: Slot[];
  weeklySessions?: number;
  months?: number;
  major?: string;
  experience?: string;
  projects?: string;
};

export function buildProfileSyncFromMilestone(
  profile: ProfileSyncTarget,
  input: CompletedMilestoneSyncInput,
): { changed: boolean; patch: ProfileSyncPatch } {
  const patch: ProfileSyncPatch = {};

  if (input.skills.length > 0) {
    const mergedSkills = mergeCompletedSkills(profile.skills, input.skills);
    if (mergedSkills.changed) patch.skills = mergedSkills.skills;
  }

  if (input.type !== "CLARIFY") {
    const texts = [input.description, input.title];

    const extractedSlots = extractMilestoneSlots(texts);
    if (extractedSlots.length > 0) {
      const mergedSlots = mergeAvailabilitySlots(profile.availability, extractedSlots);
      if (mergedSlots.changed) patch.availability = mergedSlots.slots;
    }

    const sessions = extractMilestoneSessions(texts);
    if (sessions !== null && (profile.weeklySessions === null || profile.weeklySessions < sessions)) {
      patch.weeklySessions = sessions;
    }

    const months = extractMilestoneMonths(texts);
    if (months !== null && (profile.months === null || profile.months < months)) {
      patch.months = months;
    }

    if (!profile.major.trim()) {
      const major = extractMilestoneMajor(texts);
      if (major) patch.major = major;
    }
  }

  const nextExperience = appendProfileEntry(profile.experience, input.title, input.experience);
  if (nextExperience.changed) patch.experience = nextExperience.value;

  const nextProjects = appendProfileEntry(profile.projects, input.title, input.projects);
  if (nextProjects.changed) patch.projects = nextProjects.value;

  return { changed: Object.keys(patch).length > 0, patch };
}
