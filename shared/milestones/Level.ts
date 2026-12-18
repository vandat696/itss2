import { z } from "zod";
import type { MilestoneType } from "@prisma/client";

export const levelSchema = z.object({
  stage: z.string(),
  parentAchievementId: z.string().nullable().optional(),
  acceptedAt: z.string().optional(),
  jobTitle: z.string(),
  steps: z.array(z.string()).min(1),
  checked: z.array(z.number().int().nonnegative()),
});

export const achievementSchema = levelSchema.extend({
  title: z.string(),
  learned: z.string(),
  completedAt: z.string(),
  skills: z.array(z.string()),
  experience: z.string(),
  projects: z.string(),
});

export function readLevel(draft: unknown) {
  return z.object({ level: levelSchema }).safeParse(draft).data?.level;
}

export function checklist(type: MilestoneType, skill: string, criteria: string) {
  const topic = skill || "kỹ năng mục tiêu";
  const steps = {
    SKILL: [`Đọc tài liệu nhập môn về ${topic} và chọn một ví dụ.`, "Tự làm lại ví dụ và kiểm tra kết quả."],
    PROJECT: [`Chọn một tính năng nhỏ để luyện ${topic}.`, "Lập trình tính năng và thử cả trường hợp nhập sai."],
    CV: ["Chọn dự án hoặc trải nghiệm liên quan đến JD.", "Viết lại phần mô tả với kết quả cụ thể và minh chứng."],
    CLARIFY: ["Đánh dấu thông tin còn thiếu trong JD.", "Soạn câu hỏi ngắn và chọn kênh liên hệ với nhà tuyển dụng."],
    RESEARCH: ["Đọc lại yêu cầu của vị trí.", "Liệt kê cách bổ sung kinh nghiệm hoặc minh chứng còn thiếu."],
    INTERVIEW: ["Chuẩn bị câu hỏi theo JD.", "Ghi âm một lần phỏng vấn thử và nghe lại."],
  };
  return [...steps[type], criteria.trim() || "Ghi lại kết quả và điều đã học."];
}

export function allChecked(steps: string[], checked: number[]) {
  return steps.every((_, index) => checked.includes(index));
}
