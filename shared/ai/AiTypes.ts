import { z } from "zod";

export const cvReviewDimensionSchema = z.object({
  label: z.string().min(1).max(120),
  score: z.number().min(0).max(100).transform((n) => Math.round(n)),
  note: z.string().min(1).max(500),
});

export const cvSectionRewriteSchema = z.object({
  section: z.string().min(1).max(120),
  issue: z.string().min(1).max(500),
  suggestion: z.string().min(1).max(1000),
});

export const cvRecommendedSkillSchema = z.object({
  skill: z.string().min(1).max(120),
  reason: z.string().min(1).max(500),
});

export const cvReviewSchema = z.object({
  summary: z.string().min(1).max(1000),
  overallReadiness: z.number().min(0).max(100).transform((n) => Math.round(n)),
  dimensions: z.array(cvReviewDimensionSchema).max(6).default([]),
  strengths: z.array(z.string().min(1).max(400)).max(8).default([]),
  improvements: z.array(z.string().min(1).max(400)).max(8).default([]),
  sectionRewrites: z.array(cvSectionRewriteSchema).max(6).default([]),
  recommendedSkills: z.array(cvRecommendedSkillSchema).max(8).default([]),
});

export type CvReviewResult = z.infer<typeof cvReviewSchema>;

export const jobGapActionSchema = z.object({
  gap: z.string().min(1).max(300),
  action: z.string().min(1).max(600),
  timeframe: z.string().min(1).max(120),
});

export const jobInterviewQuestionSchema = z.object({
  question: z.string().min(1).max(500),
  hint: z.string().min(1).max(600),
});

export const jobAdviceSchema = z.object({
  summary: z.string().min(1).max(1000),
  gapActions: z.array(jobGapActionSchema).max(8).default([]),
  cvTailoringTips: z.array(z.string().min(1).max(500)).max(8).default([]),
  interviewQuestions: z.array(jobInterviewQuestionSchema).max(6).default([]),
});

export type JobAdviceResult = z.infer<typeof jobAdviceSchema>;

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Vui lòng nhập câu hỏi của bạn.").max(1500, "Câu hỏi tối đa 1.500 ký tự."),
  history: z.array(chatMessageSchema).max(8).default([]),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const aiMilestoneTypeSchema = z.enum(["CV", "SKILL", "PROJECT", "RESEARCH", "INTERVIEW", "CLARIFY"]);

export const aiGeneratedMissionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  type: aiMilestoneTypeSchema,
  targetSkill: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().min(1).max(600),
  completionCriteria: z.string().trim().min(1).max(500),
  rationale: z.string().trim().min(1).max(500),
  dueInDays: z
    .number()
    .min(1)
    .max(60)
    .transform((n) => Math.round(n))
    .optional()
    .default(7),
  steps: z.array(z.string().trim().min(1).max(240)).min(2).max(5),
});

export const aiGapMissionsSchema = z.object({
  summary: z.string().trim().min(1).max(1000),
  missions: z.array(aiGeneratedMissionSchema).min(1).max(6),
});

export type AiGeneratedMission = z.infer<typeof aiGeneratedMissionSchema>;
export type AiGapMissionsPlan = z.infer<typeof aiGapMissionsSchema>;

export type GapMissionsApiResponse = {
  summary: string;
  created: Array<{
    id: string;
    title: string;
    type: z.infer<typeof aiMilestoneTypeSchema>;
    targetSkill: string;
    rationale: string;
    dueDate: string;
    steps: string[];
  }>;
  skippedCount: number;
};
