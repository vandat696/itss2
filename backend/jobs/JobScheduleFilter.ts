import type { Job } from "./JobPostingQueries";
import { coversSlot, isSessionCount, parseSlot, type Evidence, type Slot } from "@/shared/matching/JobMatchingRules";

export function scheduleSlots(job: Job): Slot[] {
  return job.requirements.flatMap((item) => {
    const slot = item.kind === "AVAILABILITY" && item.type !== "UNCLEAR" && (!item.sourceText || item.reviewed) ? parseSlot(item.value) : null;
    return slot ? [slot] : [];
  });
}

export function fitsProfileSchedule(job: Job, profile: Evidence | null) {
  if (!profile) return false;
  const required = job.requirements.filter((item) => item.type === "REQUIRED"
    && (item.kind === "AVAILABILITY" || item.kind === "SESSIONS"));
  const knownDays = new Set(required.filter((item) => item.kind === "AVAILABILITY").map((item) => parseSlot(item.value)?.day).filter(Boolean));
  if (profile.weeklySessions != null && profile.weeklySessions < knownDays.size) return false;
  return required.length > 0 && required.every((item) => {
    if (item.sourceText && !item.reviewed) return false;
    if (item.kind === "SESSIONS") return isSessionCount(item.value) && profile.weeklySessions != null && profile.weeklySessions >= Number(item.value);
    const slot = parseSlot(item.value);
    return slot !== null && coversSlot(profile.availability, slot);
  });
}
