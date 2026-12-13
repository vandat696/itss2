import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { ApiError } from "@/backend/http/JsonApi";
import { long, required, short, validate } from "@/shared/FormValidation";
import { calendarToday, completeMilestone, milestoneTypes, validDueDate } from "@/shared/milestones/MilestoneRules";
import { normalizeSkills } from "@/backend/profile/ProfileService";

const metadataSchema = z.object({
  title: required("Hãy nhập tên cột mốc."),
  description: long.default(""),
  type: z.enum(milestoneTypes),
  jobId: z.string().min(1).max(120).nullable().default(null),
  dueDate: z.string().refine(validDueDate, "Hạn hoàn thành không hợp lệ.").nullable().default(null),
  career: short.default(""),
  successCriteria: long.default(""),
  rationale: long.default(""),
  targetSkill: short.default(""),
  complete: z.boolean().default(false),
});
export const learningDetailsSchema = z.object({ experience: long.default(""), projects: long.default("") });
export const learningSchema = learningDetailsSchema.extend({
  learned: long.default(""),
  skills: z.array(short.min(1)).max(60).default([]),
});
const milestoneSchema = metadataSchema.extend({ result: learningSchema.optional() });
const archivedLearning = "Đã hoàn thành cột mốc.";

export const milestoneInclude = { result: true } as const;
export type MilestoneWithResult = Prisma.MilestoneGetPayload<{ include: typeof milestoneInclude }>;

async function writeLearning(
  tx: Prisma.TransactionClient,
  milestone: { id: string; title: string; jobId: string | null },
  learning: z.infer<typeof learningSchema>,
) {
  const skills = normalizeSkills(learning.skills);
  const fields = {
    title: milestone.title,
    detail: learning.learned || archivedLearning,
    skills,
    learningResult: { experience: learning.experience, projects: learning.projects },
  };
  const progress = await tx.progressRecord.upsert({
    where: { milestoneId: milestone.id },
    create: { ...fields, kind: "MILESTONE", milestoneId: milestone.id },
    update: fields,
  });

  // Also keep GrowthRecord timeline in sync so completed milestones appear on the chronological growth timeline.
  const existingGrowth = await tx.growthRecord.findFirst({ where: { milestoneId: milestone.id } });
  const growthFields = {
    title: milestone.title,
    knowledge: learning.learned || archivedLearning,
    skillsGained: skills,
    experienceGained: learning.experience,
    projectsGained: learning.projects,
    jobId: milestone.jobId,
  };
  if (existingGrowth) {
    await tx.growthRecord.update({ where: { id: existingGrowth.id }, data: growthFields });
  } else {
    await tx.growthRecord.create({
      data: {
        ...growthFields,
        achievedOn: calendarToday(),
        milestoneId: milestone.id,
      },
    });
  }

  return progress;
}

export async function writeMilestone(id: string, input: unknown) {
  const { complete, result, ...metadata } = validate(milestoneSchema, input);
  return db.$transaction(async (tx) => {
    const fields = { ...metadata, ...(result ? { learned: result.learned, learningDraft: result } : {}) };
    let milestone = id
      ? await tx.milestone.update({ where: { id }, data: fields, include: milestoneInclude })
      : await tx.milestone.create({ data: { ...fields, learned: result?.learned ?? "" }, include: milestoneInclude });
    if (complete && milestone.status !== "COMPLETED") {
      const { completedAt, status } = completeMilestone(milestone.completedAt, new Date());
      milestone = await tx.milestone.update({
        where: { id: milestone.id },
        data: { completedAt, status },
        include: milestoneInclude,
      });
    }
    if (milestone.status === "COMPLETED" && (result || complete)) {
      const learning =
        result ??
        learningSchema.safeParse(milestone.learningDraft).data ?? {
          learned: milestone.learned,
          skills: [],
          experience: "",
          projects: "",
        };
      if (result || !milestone.result) milestone.result = await writeLearning(tx, milestone, learning);
    } else if (milestone.result && milestone.result.title !== milestone.title) {
      milestone.result = await tx.progressRecord.update({
        where: { id: milestone.result.id },
        data: { title: milestone.title },
      });
    }
    return milestone;
  });
}

export async function saveLearningResult(id: string, input: unknown) {
  const learning = validate(learningSchema, input);
  return db.$transaction(async (tx) => {
    const milestone = await tx.milestone.update({ where: { id }, data: { learned: learning.learned } });
    if (milestone.status !== "COMPLETED") throw new ApiError("Hãy hoàn thành cột mốc trước khi lưu thành quả.", 409);
    return writeLearning(tx, milestone, learning);
  });
}

export const removeMilestone = (id: string) => db.milestone.delete({ where: { id } });
