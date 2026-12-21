import { allChecked, readLevel } from "@/shared/milestones/Level";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { DEFAULT_TRANSACTION_OPTIONS, withDatabaseRetry } from "@/backend/database/DatabaseConnection";
import { db } from "@/backend/database/PrismaClient";
import { ApiError } from "@/backend/http/JsonApi";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { long, required, short, validate } from "@/shared/FormValidation";
import { defaultCriteria, defaultDeadline, calendarToday, completeMilestone, milestoneTypes, validDueDate } from "@/shared/milestones/MilestoneRules";
import { normalizeSkills } from "@/backend/profile/ProfileService";
import { safeSlots } from "@/backend/profile/ProfileData";
import { buildProfileSyncFromMilestone } from "@/shared/profile/MilestoneProfileSync";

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
const milestoneSchema = metadataSchema.extend({
  checked: z.array(z.number().int().min(0).max(10)).max(10).optional(),
  result: learningSchema.optional(),
});
const archivedLearning = "Đã hoàn thành cột mốc.";

export const milestoneInclude = { result: true } as const;
export type MilestoneWithResult = Prisma.MilestoneGetPayload<{ include: typeof milestoneInclude }>;

async function writeLearning(
  tx: Prisma.TransactionClient,
  userId: string,
  milestone: MilestoneWithResult,
  learning: z.infer<typeof learningSchema>,
) {
  const skills = normalizeSkills(
    learning.skills.length > 0 ? learning.skills : milestone.targetSkill ? [milestone.targetSkill] : [],
  );
  // Freeze the first completion even if the live milestone is edited or deleted later.
  const level = readLevel(milestone.learningDraft);
  const previous = milestone.result?.learningResult;
  const saved = previous && typeof previous === "object" && !Array.isArray(previous) && previous.achievement;
  const achievement = saved || (level && milestone.completedAt && {
    ...level, ...learning, skills, title: milestone.title, completedAt: milestone.completedAt.toISOString(),
  });
  const fields = {
    title: milestone.title,
    detail: learning.learned || archivedLearning,
    skills,
    learningResult: { experience: learning.experience, projects: learning.projects, ...(achievement ? { achievement } : {}) },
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

  // Automatically sync completed milestone outcomes (skills, availability slots,
  // weekly sessions, experience, projects, etc.) into StudentProfile so job match
  // percentages and requirement statuses reflect newly completed milestones right away.
  const profile = await tx.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      skills: true,
      availability: true,
      weeklySessions: true,
      months: true,
      major: true,
      experience: true,
      projects: true,
    },
  });
  if (profile) {
    const synced = buildProfileSyncFromMilestone(
      {
        ...profile,
        availability: safeSlots(profile.availability),
      },
      {
        title: milestone.title,
        description: milestone.description,
        type: milestone.type,
        skills,
        experience: learning.experience,
        projects: learning.projects,
      },
    );
    if (synced.changed) {
      await tx.studentProfile.update({
        where: { id: profile.id },
        data: synced.patch,
      });
    }
  }

  return progress;
}

export async function writeMilestone(
  userId: string,
  id: string,
  input: unknown,
  draft: { journeyId?: string; assessmentId?: string } = {},
) {
  const { complete, result, checked, ...metadata } = validate(milestoneSchema, input);
  return withDatabaseRetry(() =>
    db.$transaction(async (tx) => {
      if (id) await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      if (metadata.jobId) {
        const visibleJob = await tx.jobPosting.findFirst({
          where: { id: metadata.jobId, ...visibleJobsWhere(userId) },
          select: { id: true },
        });
        if (!visibleJob) throw new ApiError("Tin tuyển dụng liên kết không tồn tại.", 404);
      }

      const existing = id ? await tx.milestone.findFirst({
        where: { id, userId },
        select: {
          id: true,
          status: true,
          dueDate: true,
          successCriteria: true,
          assessmentId: true,
          jobId: true,
          learningDraft: true,
          completedAt: true,
          rationale: true,
          targetSkill: true,
        },
      }) : null;
      if (id && !existing) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);

      metadata.dueDate ??= existing?.dueDate ?? defaultDeadline();
      metadata.successCriteria ||= existing?.successCriteria || defaultCriteria(metadata.type);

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
      const level = readLevel(existing?.learningDraft);
      if (level && !existing?.completedAt) {
        if (checked) level.checked = [...new Set(checked)];
        level.steps[level.steps.length - 1] = metadata.successCriteria || "Ghi lại kết quả và điều đã học.";
        if (complete && !allChecked(level.steps, level.checked)) {
          throw new ApiError("Hãy đánh dấu đủ các bước trước khi hoàn thành.", 400);
        }
      }
      const fallbackLearning = learningSchema.safeParse(existing?.learningDraft).data ?? {
        learned: "",
        skills: [],
        experience: "",
        projects: "",
      };
      const completion =
        complete && existing?.status !== "COMPLETED"
          ? completeMilestone(existing?.completedAt ?? null, new Date())
          : null;
      const fields = {
        ...metadata,
        targetSkill: level || metadata.type === "SKILL" ? existing?.targetSkill ?? metadata.targetSkill : "",
        ...(result ? { learned: result.learned, learningDraft: result } : {}),
        ...(level && {
          learningDraft: { ...(result ?? fallbackLearning), level },
          rationale: existing?.rationale,
        }),
        ...(completion ? { completedAt: completion.completedAt, status: completion.status } : {}),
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
    }, DEFAULT_TRANSACTION_OPTIONS),
  );
}

export async function saveLearningResult(userId: string, id: string, input: unknown) {
  const learning = validate(learningSchema, input);
  return withDatabaseRetry(() =>
    db.$transaction(async (tx) => {
      const existing = await tx.milestone.findFirst({ where: { id, userId }, select: { id: true } });
      if (!existing) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);
      const milestone = await tx.milestone.update({ where: { id }, data: { learned: learning.learned }, include: milestoneInclude });
      if (milestone.status !== "COMPLETED") throw new ApiError("Hãy hoàn thành cột mốc trước khi lưu thành quả.", 409);
      return writeLearning(tx, userId, milestone, learning);
    }, DEFAULT_TRANSACTION_OPTIONS),
  );
}

export async function removeMilestone(userId: string, id: string) {
  return withDatabaseRetry(() =>
    db.$transaction(async (tx) => {
      const milestone = await tx.milestone.findFirst({
        where: { id, userId },
        select: { journeyId: true, type: true, learningDraft: true, status: true, completedAt: true },
      });
      if (!milestone) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);
      if (milestone.completedAt || milestone.status === "COMPLETED") {
        throw new ApiError("Không thể xóa cột mốc đã hoàn thành.", 409);
      }
      const deleted = await tx.milestone.deleteMany({ where: { id, userId, status: "OPEN", completedAt: null } });
      if (deleted.count === 0) throw new ApiError("Không thể xóa cột mốc đã hoàn thành.", 409);
      return milestone;
    }, DEFAULT_TRANSACTION_OPTIONS),
  );
}
