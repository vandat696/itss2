import {
  majorMatches,
  normalizeExperienceValue,
  normalizeSlotText,
  skillMatches,
} from "@/shared/matching/SkillNormalizer";

export const requirementTypes = ["REQUIRED", "PREFERRED", "UNCLEAR"] as const;
export const criteria = ["SKILL", "MAJOR", "EXPERIENCE", "AVAILABILITY", "SESSIONS", "OTHER"] as const;
export const outcomes = ["MET", "GAP", "UNKNOWN"] as const;
export type Outcome = typeof outcomes[number];
export type Requirement = { id: string; type: typeof requirementTypes[number]; kind: typeof criteria[number]; value: string; sourceText?: string };
export type Item = Requirement & { outcome: Outcome; explanation?: string; evidence?: string; method?: "AUTOMATIC" | "SELF" };
export type Slot = { day: number; start: string; end: string };
export type Evidence = { skills: string[]; major: string; months: number | null; availability: Slot[]; weeklySessions?: number | null };

export const normalize = (value: string) => value.trim().normalize("NFC").toLocaleLowerCase("vi");
export const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const days = [2, 3, 4, 5, 6, 7, 8];
export const dayLabel = (day: number) => day === 8 ? "Chủ nhật" : `Thứ ${day}`;

export function parseSlot(value: string): Slot | null {
  const match = /^([2-8])\s+(\S+)-(\S+)$/.exec(value.trim());
  if (!match || !timePattern.test(match[2]) || !timePattern.test(match[3]) || match[2] >= match[3]) return null;
  return { day: Number(match[1]), start: match[2], end: match[3] };
}

export function coversSlot(availability: Slot[], slot: Slot) {
  const ranges = availability.filter((range) => range.day === slot.day).sort((a, b) => a.start.localeCompare(b.start));
  let coveredUntil = slot.start;
  for (const range of ranges) {
    if (range.start > coveredUntil) break;
    if (range.end > coveredUntil) coveredUntil = range.end;
    if (coveredUntil >= slot.end) return true;
  }
  return false;
}

export const isSessionCount = (value: string) => /^[1-7]$/.test(value);

const weights = { REQUIRED: 2, PREFERRED: 1, UNCLEAR: 0 };
export function scorePoints(items: Item[]) {
  let possible = 0;
  let earned = 0;
  for (const item of items) {
    if (item.outcome === "UNKNOWN") continue;
    const weight = weights[item.type];
    possible += weight;
    if (item.outcome === "MET") earned += weight;
  }
  return { earned, possible };
}

export function score(items: Item[]): number | null {
  const { earned, possible } = scorePoints(items);
  return possible ? Math.round(100 * earned / possible) : null;
}

export function assessmentSummary(items: Item[]) {
  const known = items.filter((item) => item.type !== "UNCLEAR" && item.outcome !== "UNKNOWN");
  return {
    assessed: known.length,
    met: known.filter((item) => item.outcome === "MET").length,
    unknown: items.length - known.length,
    requiredGaps: known.filter((item) => item.type === "REQUIRED" && item.outcome === "GAP").length,
  };
}

export function requirementLabel(item: Pick<Requirement, "kind" | "value">) {
  if (item.kind === "EXPERIENCE" && /^\d+$/.test(item.value)) return `${item.value} tháng kinh nghiệm`;
  if (item.kind === "SESSIONS" && isSessionCount(item.value)) return `${item.value} buổi mỗi tuần`;
  if (item.kind === "AVAILABILITY") {
    const slot = parseSlot(item.value);
    if (slot) return `${dayLabel(slot.day)} · ${slot.start}–${slot.end}`;
  }
  return item.value;
}

function evidenceFor(profile: Evidence | null, kind: Requirement["kind"]): string {
  if (!profile) return "Chưa có hồ sơ năng lực tại lần đối chiếu này.";
  switch (kind) {
    case "SKILL": return profile.skills.length ? `Kỹ năng đã khai báo: ${profile.skills.join(", ")}.` : "Chưa khai báo kỹ năng.";
    case "MAJOR": return profile.major ? `Chuyên ngành đã khai báo: ${profile.major}.` : "Chưa khai báo chuyên ngành.";
    case "EXPERIENCE": return profile.months !== null ? `Kinh nghiệm đã khai báo: ${profile.months} tháng.` : "Chưa khai báo số tháng kinh nghiệm.";
    case "AVAILABILITY": return profile.availability.length ? `Lịch rảnh: ${profile.availability.map((slot) => `${dayLabel(slot.day)} ${slot.start}–${slot.end}`).join("; ")}.` : "Chưa khai báo lịch rảnh.";
    case "SESSIONS": return profile.weeklySessions != null ? `Số buổi có thể làm: ${profile.weeklySessions} buổi/tuần.` : "Chưa khai báo số buổi có thể làm mỗi tuần.";
    case "OTHER": return "Điều kiện này cần được bạn kiểm tra trực tiếp.";
  }
}

function explain(profile: Evidence | null, requirement: Requirement, outcome: Outcome): string {
  if (requirement.type === "UNCLEAR") return "Chưa rõ mức độ quan trọng của yêu cầu. Tiêu chí này chưa được tính điểm; bạn có thể hỏi nhà tuyển dụng trước khi quyết định.";
  if (!profile) return "Chưa có hồ sơ để đối chiếu. Bổ sung thông tin sẽ giúp làm rõ yêu cầu này.";
  if (outcome === "UNKNOWN") {
    return requirement.kind === "OTHER" || (requirement.kind === "AVAILABILITY" && !parseSlot(normalizeSlotText(requirement.value))) || (requirement.kind === "SESSIONS" && !isSessionCount(requirement.value))
      ? "Chưa thể tự động đối chiếu điều kiện này. Bạn có thể xác nhận với nhà tuyển dụng hoặc tự đánh giá khi đã có đủ thông tin."
      : "Hồ sơ chưa có đủ thông tin cho tiêu chí này. Trạng thái chưa xác định không đồng nghĩa với việc bạn thiếu năng lực.";
  }
  switch (requirement.kind) {
    case "SKILL":
      return outcome === "MET"
        ? "Kỹ năng này xuất hiện trong hồ sơ đã khai báo (đã chuẩn hóa từ đồng nghĩa)."
        : "Chưa tìm thấy tên kỹ năng này trong hồ sơ. Bạn có thể bổ sung thông tin, kiểm tra cách gọi tương đương hoặc tạo một mục tiêu học tập.";
    case "MAJOR":
      return outcome === "MET"
        ? "Tên chuyên ngành trong hồ sơ trùng với yêu cầu đã xác nhận (đã chuẩn hóa từ đồng nghĩa)."
        : "Tên chuyên ngành chưa trùng theo cách ghi hiện tại. Hãy kiểm tra nhà tuyển dụng có chấp nhận ngành tương đương không.";
    case "EXPERIENCE":
      return outcome === "MET"
        ? "Số tháng kinh nghiệm đã khai báo đạt mức yêu cầu."
        : "Số tháng đã khai báo thấp hơn yêu cầu. Bạn có thể hỏi xem dự án cá nhân hoặc hoạt động liên quan có được tính không.";
    case "AVAILABILITY":
      return outcome === "MET"
        ? "Các khoảng rảnh đã khai báo bao phủ toàn bộ ca làm này."
        : "Lịch rảnh hiện chưa bao phủ toàn bộ ca làm. Bạn có thể hỏi khả năng đổi ca hoặc điều chỉnh theo lịch học.";
    case "SESSIONS":
      return outcome === "MET"
        ? "Số buổi bạn có thể làm đạt yêu cầu."
        : "Số buổi bạn có thể làm thấp hơn yêu cầu. Bạn có thể hỏi về cách sắp xếp ca.";
    case "OTHER":
      return "Bạn đã xác nhận điều kiện này.";
  }
}

export function selfAssessmentExplanation(outcome: Outcome) {
  return outcome === "MET"
    ? "Bạn đã tự xác nhận đáp ứng tiêu chí này."
    : outcome === "GAP"
      ? "Bạn đã tự xác nhận còn điều cần bổ sung ở tiêu chí này."
      : "Bạn đã đánh dấu cần thêm thông tin trước khi kết luận tiêu chí này.";
}

export function compareProfileSkill(skills: readonly string[], requirement: string): Outcome {
  if (!skills.some(skill => skill.trim())) return "UNKNOWN";
  return skills.some(skill => skillMatches(skill, requirement)) ? "MET" : "GAP";
}

export class MatchingService {
  assess(profile: Evidence | null, requirements: Requirement[]): Item[] {
    return requirements.map((requirement) => {
      const outcome = this.evaluate(profile, requirement);
      return {
        ...requirement,
        outcome,
        explanation: explain(profile, requirement, outcome),
        evidence: evidenceFor(profile, requirement.kind),
        method: "AUTOMATIC",
      };
    });
  }

  private evaluate(profile: Evidence | null, requirement: Requirement): Outcome {
    if (requirement.type === "UNCLEAR" || !profile) return "UNKNOWN";
    switch (requirement.kind) {
      case "SKILL":
        return compareProfileSkill(profile.skills, requirement.value);
      case "MAJOR":
        return !profile.major.trim()
          ? "UNKNOWN"
          : majorMatches(profile.major, requirement.value)
            ? "MET"
            : "GAP";
      case "EXPERIENCE": {
        const normalized = normalizeExperienceValue(requirement.value);
        const needed = /^\d+$/.test(normalized) ? Number(normalized) : NaN;
        if (profile.months === null || Number.isNaN(needed)) return "UNKNOWN";
        return profile.months >= needed ? "MET" : "GAP";
      }
      case "AVAILABILITY": {
        const slot = parseSlot(normalizeSlotText(requirement.value));
        if (!slot || !profile.availability.length) return "UNKNOWN";
        return coversSlot(profile.availability, slot) ? "MET" : "GAP";
      }
      case "SESSIONS": {
        if (profile.weeklySessions == null || !isSessionCount(requirement.value)) return "UNKNOWN";
        return profile.weeklySessions >= Number(requirement.value) ? "MET" : "GAP";
      }
      case "OTHER":
        return "UNKNOWN";
    }
  }
}
