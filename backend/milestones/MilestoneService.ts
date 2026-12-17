import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { ApiError } from "@/backend/http/JsonApi";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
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
  userId: string,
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
    create: { ...fields, userId, kind: "MILESTONE", milestoneId: milestone.id },
    update: fields,
  });

  // Also keep GrowthRecord timeline in sync so completed milestones appear on the chronological growth timeline.
  const existingGrowth = await tx.growthRecord.findFirst({ where: { milestoneId: milestone.id, userId } });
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
        userId,
        achievedOn: calendarToday(),
        milestoneId: milestone.id,
      },
    });
  }

  return progress;
}

export async function writeMilestone(
  userId: string,
  id: string,
  input: unknown,
  draft: { journeyId?: string; assessmentId?: string } = {},
) {
  const { complete, result, ...metadata } = validate(milestoneSchema, input);
  return db.$transaction(async (tx) => {
    if (metadata.jobId) {
      const visibleJob = await tx.jobPosting.findFirst({
        where: { id: metadata.jobId, ...visibleJobsWhere(userId) },
        select: { id: true },
      });
      if (!visibleJob) throw new ApiError("Tin tuyển dụng liên kết không tồn tại.", 404);
    }

    const existing = id ? await tx.milestone.findFirst({
      where: { id, userId },
      select: { id: true, assessmentId: true, jobId: true },
    }) : null;
    if (id && !existing) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);

    const journeyId = id ? undefined : draft.journeyId;
    if (journeyId && !await tx.careerJourney.findFirst({ where: { id: journeyId, userId }, select: { id: true } })) {
      throw new ApiError("Hành trình này không còn tồn tại.", 404);
    }
    const source = !id && draft.assessmentId && metadata.jobId
      ? await tx.matchAssessment.findFirst({
          where: { id: draft.assessmentId, jobId: metadata.jobId, userId },
          select: { id: true },
        })
      : null;
    const fields = {
      ...metadata,
      ...(result ? { learned: result.learned, learningDraft: result } : {}),
      assessmentId: existing?.jobId === metadata.jobId ? existing?.assessmentId : source?.id ?? null,
    };
    let milestone: MilestoneWithResult;
    if (existing) {
      milestone = await tx.milestone.update({ where: { id, userId }, data: fields, include: milestoneInclude });
    } else {
      milestone = await tx.milestone.create({
        data: { ...fields, userId, journeyId, learned: result?.learned ?? "" },
        include: milestoneInclude,
      });
    }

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
      if (result || !milestone.result) milestone.result = await writeLearning(tx, userId, milestone, learning);
    } else if (milestone.result && milestone.result.title !== milestone.title) {
      milestone.result = await tx.progressRecord.update({
        where: { id: milestone.result.id },
        data: { title: milestone.title },
      });
    }
    return milestone;
  });
}

export async function saveLearningResult(userId: string, id: string, input: unknown) {
  const learning = validate(learningSchema, input);
  return db.$transaction(async (tx) => {
    const existing = await tx.milestone.findFirst({ where: { id, userId }, select: { id: true } });
    if (!existing) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);
    const milestone = await tx.milestone.update({ where: { id }, data: { learned: learning.learned } });
    if (milestone.status !== "COMPLETED") throw new ApiError("Hãy hoàn thành cột mốc trước khi lưu thành quả.", 409);
    return writeLearning(tx, userId, milestone, learning);
  });
}

export async function removeMilestone(userId: string, id: string) {
  return db.$transaction(async (tx) => {
    const milestone = await tx.milestone.findFirst({ where: { id, userId }, select: { journeyId: true } });
    const deleted = await tx.milestone.deleteMany({ where: { id, userId } });
    if (!milestone || deleted.count === 0) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);
    return milestone;
  });
}
