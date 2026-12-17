import {
  dayLabel,
  isSessionCount,
  parseSlot,
  type Requirement,
  type Slot,
} from "@/shared/matching/JobMatchingRules";
import type { ScheduleConflictItem, ScheduleConflictReport } from "@/shared/career/CareerTypes";

export type ScheduleProfileInput = {
  availability: Slot[];
  classSchedule: Slot[];
  weeklySessions: number | null;
};

export type ScheduleJobInput = {
  requirements: Pick<Requirement, "kind" | "type" | "value">[];
  sessionsPerWeek?: number | null;
  schedule?: string;
};

export function formatSlot(slot: Slot): string {
  return `${dayLabel(slot.day)} ${slot.start}–${slot.end}`;
}

/**
 * Strict open-interval overlap check.
 * Adjacent shifts (e.g., 07:00-09:00 and 09:00-12:00) do NOT overlap because 09:00 < 09:00 is false.
 */
export function slotsOverlap(a: Slot, b: Slot): boolean {
  return a.day === b.day && a.start < b.end && b.start < a.end;
}

export function isCoveredByAvailability(jobSlot: Slot, availability: Slot[]): boolean {
  const ranges = availability
    .filter((range) => range.day === jobSlot.day)
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  let coveredUntil = jobSlot.start;
  for (const range of ranges) {
    if (range.start > coveredUntil) break;
    if (range.end > coveredUntil) coveredUntil = range.end;
  }
  return coveredUntil >= jobSlot.end;
}

export function evaluateScheduleCompatibility(
  profile: ScheduleProfileInput | null,
  job: ScheduleJobInput,
): ScheduleConflictReport {
  const conflicts: ScheduleConflictItem[] = [];
  const jobAvailabilityReqs = job.requirements.filter((req) => req.kind === "AVAILABILITY");
  const concreteJobSlots: Slot[] = [];
  let hasUnclearJobSchedule = false;

  for (const req of jobAvailabilityReqs) {
    if (req.type === "UNCLEAR") {
      hasUnclearJobSchedule = true;
      continue;
    }
    const parsed = parseSlot(req.value);
    if (parsed) concreteJobSlots.push(parsed);
    else hasUnclearJobSchedule = true;
  }

  let jobSessions = job.sessionsPerWeek ?? null;
  for (const req of job.requirements) {
    if (req.kind !== "SESSIONS") continue;
    if (req.type === "UNCLEAR" || !isSessionCount(req.value)) {
      hasUnclearJobSchedule = true;
      continue;
    }
    const value = Number(req.value);
    if (jobSessions === null || value > jobSessions) jobSessions = value;
  }

  if (!profile) {
    return {
      status: "NEEDS_CONFIRMATION",
      summary: "Chưa có dữ liệu lịch học và giờ rảnh trong hồ sơ để kiểm tra tương thích lịch làm việc.",
      conflicts: [
        {
          kind: "MISSING_SCHEDULE",
          reason: "Hãy bổ sung lịch học, giờ rảnh hoặc số buổi có thể làm việc/tuần trong hồ sơ.",
        },
      ],
    };
  }

  const hasAnyProfileSchedule =
    profile.availability.length > 0 || profile.classSchedule.length > 0 || profile.weeklySessions !== null;
  const hasAnyJobSchedule = concreteJobSlots.length > 0 || jobSessions !== null;

  if (!hasAnyJobSchedule) {
    return {
      status: "NEEDS_CONFIRMATION",
      summary: hasUnclearJobSchedule
        ? "Lịch làm việc trong JD chưa cụ thể (linh hoạt/trao đổi) — cần xác nhận trực tiếp với doanh nghiệp."
        : "JD chưa có khung giờ làm việc cụ thể để kiểm tra xung đột lịch.",
      conflicts: [
        {
          kind: "MISSING_SCHEDULE",
          reason: job.schedule
            ? `JD ghi lịch: "${job.schedule}". Hãy xác nhận khung giờ cố định hay linh hoạt theo lịch học.`
            : "JD chưa ghi rõ khung giờ và số buổi làm việc cụ thể.",
        },
      ],
    };
  }

  if (!hasAnyProfileSchedule) {
    return {
      status: "NEEDS_CONFIRMATION",
      summary: "Hồ sơ chưa khai báo lịch học, giờ rảnh hoặc số buổi/tuần — cần bổ sung để kiểm tra xung đột lịch.",
      conflicts: [
        {
          kind: "MISSING_SCHEDULE",
          reason: "Chưa có dữ liệu lịch trong hồ sơ cá nhân để đối chiếu với ca làm việc của JD.",
        },
      ],
    };
  }

  for (const jobSlot of concreteJobSlots) {
    for (const classSlot of profile.classSchedule) {
      if (slotsOverlap(classSlot, jobSlot)) {
        conflicts.push({
          kind: "CLASS_OVERLAP",
          day: jobSlot.day,
          jobSlot: formatSlot(jobSlot),
          profileSlot: formatSlot(classSlot),
          reason: `Ca làm ${formatSlot(jobSlot)} bị trùng với lịch học ${formatSlot(classSlot)}.`,
        });
      }
    }

    if (profile.availability.length > 0 && !isCoveredByAvailability(jobSlot, profile.availability)) {
      conflicts.push({
        kind: "OUTSIDE_AVAILABILITY",
        day: jobSlot.day,
        jobSlot: formatSlot(jobSlot),
        reason: `Ca làm ${formatSlot(jobSlot)} nằm ngoài khoảng giờ rảnh bạn đã khai báo.`,
      });
    }
  }

  if (jobSessions !== null && profile.weeklySessions !== null && profile.weeklySessions < jobSessions) {
    conflicts.push({
      kind: "INSUFFICIENT_SESSIONS",
      reason: `JD yêu cầu tối thiểu ${jobSessions} buổi/tuần, nhưng hồ sơ hiện khai báo tối đa ${profile.weeklySessions} buổi/tuần.`,
    });
  }

  if (conflicts.length > 0) {
    return {
      status: "CONFLICT",
      summary: `Phát hiện ${conflicts.length} cảnh báo xung đột lịch làm việc (hiển thị riêng, không gộp vào điểm phù hợp kỹ năng).`,
      conflicts,
    };
  }

  const missingSessionComparison = jobSessions !== null && profile.weeklySessions === null;
  const missingAvailabilityCheck = concreteJobSlots.length > 0 && profile.availability.length === 0;
  if (hasUnclearJobSchedule || missingSessionComparison || missingAvailabilityCheck) {
    const missingReasons: ScheduleConflictItem[] = [];
    if (missingAvailabilityCheck) {
      missingReasons.push({
        kind: "MISSING_SCHEDULE",
        reason: "Hồ sơ chưa khai báo khung giờ rảnh để xác nhận có thể đáp ứng ca làm việc của JD.",
      });
    }
    if (missingSessionComparison) {
      missingReasons.push({
        kind: "MISSING_SCHEDULE",
        reason: `JD yêu cầu ${jobSessions} buổi/tuần nhưng hồ sơ chưa khai báo số buổi có thể làm việc/tuần.`,
      });
    }
    if (hasUnclearJobSchedule) {
      missingReasons.push({
        kind: "MISSING_SCHEDULE",
        reason: "Một số điều kiện lịch trong JD chưa rõ ràng, nên xác nhận lại khi trao đổi với doanh nghiệp.",
      });
    }
    return {
      status: "NEEDS_CONFIRMATION",
      summary: "Chưa phát hiện trùng ca học nhưng vẫn còn thông tin lịch cần xác nhận thêm.",
      conflicts: missingReasons,
    };
  }

  return {
    status: "COMPATIBLE",
    summary: "Lịch học, giờ rảnh và số buổi/tuần hiện tại tương thích với ca làm việc của tin tuyển dụng.",
    conflicts: [],
  };
}
