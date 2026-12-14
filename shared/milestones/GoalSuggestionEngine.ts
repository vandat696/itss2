import { canonicalSkill, plainText } from "@/shared/matching/SkillDictionary";
import { requirementLabel, type Item } from "@/shared/matching/JobMatchingRules";
import { calendarToday } from "@/shared/milestones/MilestoneRules";
import type { GoalCandidate } from "@/shared/career/CareerTypes";

export function addCalendarDays(ymd: string, daysToAdd: number): string {
  const date = new Date(`${ymd}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + daysToAdd);
  return date.toISOString().slice(0, 10);
}

export type GoalSuggestionOutput = {
  jobId: string;
  jobTitle: string;
  missingSkills: string[];
  candidates: GoalCandidate[];
  emptyReason: string | null;
};

export function generateGoalCandidates(params: {
  jobId: string;
  jobTitle: string;
  items: Item[];
  today?: string;
}): GoalSuggestionOutput {
  const today = params.today ?? calendarToday();
  const skillGaps = params.items
    .filter((item) => item.kind === "SKILL" && item.type !== "UNCLEAR" && item.outcome === "GAP")
    .sort((a, b) => (a.type === "REQUIRED" ? 0 : 1) - (b.type === "REQUIRED" ? 0 : 1));

  const seenSkills = new Map<string, { canonical: string; type: "REQUIRED" | "PREFERRED" }>();
  for (const item of skillGaps) {
    const canonical = canonicalSkill(item.value);
    const key = plainText(canonical);
    if (!key) continue;
    const prev = seenSkills.get(key);
    const reqType = item.type === "REQUIRED" ? "REQUIRED" : "PREFERRED";
    if (!prev || (reqType === "REQUIRED" && prev.type !== "REQUIRED")) {
      seenSkills.set(key, { canonical, type: reqType });
    }
  }

  const candidates: GoalCandidate[] = [];
  const missingSkills = [...seenSkills.values()].map((s) => s.canonical);

  for (const { canonical, type } of seenSkills.values()) {
    const levelText = type === "REQUIRED" ? "yêu cầu bắt buộc" : "yêu cầu ưu tiên";
    const keyBase = plainText(canonical).replace(/\s+/g, "-");

    candidates.push({
      key: `${params.jobId}:skill:${keyBase}`,
      title: `Học & thực hành nền tảng ${canonical}`,
      type: "SKILL",
      targetSkill: canonical,
      rationale: `${canonical} là ${levelText} của vị trí "${params.jobTitle}" nhưng chưa xuất hiện trong hồ sơ hiện tại.`,
      completionCriteria: `Hoàn thành ít nhất 1 bài thực hành nhỏ bằng ${canonical} và ghi lại 3 kiến thức cốt lõi đã nắm được.`,
      description: `Tập trung học các khái niệm cốt lõi của ${canonical} gắn trực tiếp với yêu cầu công việc "${params.jobTitle}".`,
      suggestedDueDate: addCalendarDays(today, 7),
      jobId: params.jobId,
    });

    candidates.push({
      key: `${params.jobId}:project:${keyBase}`,
      title: `Làm mini-project áp dụng ${canonical}`,
      type: "PROJECT",
      targetSkill: canonical,
      rationale: `Có sản phẩm nhỏ minh chứng cho kỹ năng ${canonical} giúp hồ sơ thuyết phục hơn với vị trí "${params.jobTitle}".`,
      completionCriteria: `Xây dựng xong 1 mini-project sử dụng ${canonical}, đẩy mã nguồn lên GitHub kèm README mô tả chức năng và ảnh chụp kết quả.`,
      description: `Triển khai một dự án nhỏ trong 1–2 tuần để biến kiến thức ${canonical} thành minh chứng thực tế.`,
      suggestedDueDate: addCalendarDays(today, 14),
      jobId: params.jobId,
    });
  }

  if (missingSkills.length > 0) {
    const primarySkills = missingSkills.slice(0, 3).join(", ");
    candidates.push({
      key: `${params.jobId}:cv:${plainText(primarySkills).replace(/\s+/g, "-")}`,
      title: `Cập nhật CV nổi bật kỹ năng ${primarySkills}`,
      type: "CV",
      targetSkill: missingSkills[0],
      rationale: `Đồng bộ hóa CV và hồ sơ với các kỹ năng còn thiếu (${primarySkills}) của vị trí "${params.jobTitle}" sau khi hoàn thành thực hành.`,
      completionCriteria: `Bổ sung mục kỹ năng và mô tả dự án liên quan đến ${primarySkills} vào CV (có đường dẫn minh chứng) và tải lên phiên bản CV mới.`,
      description: `Rà soát lại CV để làm nổi bật các kỹ năng và dự án liên quan trực tiếp đến vị trí mục tiêu.`,
      suggestedDueDate: addCalendarDays(today, 10),
      jobId: params.jobId,
    });
  }

  const clarifyItems = params.items.filter((item) => item.type === "UNCLEAR" || item.outcome === "UNKNOWN").slice(0, 2);
  for (const item of clarifyItems) {
    const label = requirementLabel(item);
    candidates.push({
      key: `${params.jobId}:clarify:${item.id}`,
      title: `Làm rõ với doanh nghiệp: ${label}`.slice(0, 160),
      type: "CLARIFY",
      targetSkill: "",
      rationale: `Tiêu chí "${label}" hiện chưa đủ thông tin để đánh giá cho vị trí "${params.jobTitle}".`,
      completionCriteria: `Gửi câu hỏi hoặc trao đổi trực tiếp với nhà tuyển dụng về "${label}" và cập nhật câu trả lời vào bản đối chiếu mới.`,
      description: `Chuẩn bị 1–2 câu hỏi ngắn gọn để xác nhận yêu cầu thực tế từ nhà tuyển dụng.`,
      suggestedDueDate: addCalendarDays(today, 3),
      jobId: params.jobId,
    });
  }

  return {
    jobId: params.jobId,
    jobTitle: params.jobTitle,
    missingSkills,
    candidates,
    emptyReason:
      candidates.length === 0
        ? "Không có kỹ năng thiếu hoặc mục cần làm rõ nào từ lần đối chiếu này. Bạn vẫn có thể tự tạo mục tiêu thủ công bên dưới."
        : null,
  };
}

function normalizedKeyText(value: string): string {
  return plainText(value).replace(/\s+/g, " ");
}

export function isDuplicateMilestone(
  existing: ReadonlyArray<{ title: string; type: string; targetSkill?: string | null; jobId?: string | null }>,
  candidate: { title: string; type: string; targetSkill?: string | null; jobId?: string | null },
): boolean {
  const targetTitle = normalizedKeyText(candidate.title);
  const targetSkill = candidate.targetSkill ? normalizedKeyText(canonicalSkill(candidate.targetSkill)) : "";

  return existing.some((item) => {
    if (normalizedKeyText(item.title) === targetTitle) return true;
    if (
      targetSkill &&
      item.targetSkill &&
      normalizedKeyText(canonicalSkill(item.targetSkill)) === targetSkill &&
      item.type === candidate.type &&
      (item.jobId ?? "") === (candidate.jobId ?? "")
    ) {
      return true;
    }
    return false;
  });
}
