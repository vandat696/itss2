"use server";

import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { checklist, readLevel } from "@/shared/milestones/Level";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { ActionState, FormError, formFailure, input, long, required, short } from "@/shared/FormValidation";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { criterionGoal, generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { defaultDeadline, validDueDate } from "@/shared/milestones/MilestoneRules";

const selectedGoalSchema = z.object({
  title: required("Tên mục tiêu không được để trống."),
  type: z.literal("SKILL"),
  description: long.optional().default(""),
  completionCriteria: long.optional().default(""),
  rationale: long.optional().default(""),
  targetSkill: short.optional().default(""),
  dueDate: z
    .string()
    .trim()
    .refine((value) => !value || validDueDate(value), "Hạn hoàn thành không hợp lệ (YYYY-MM-DD).")
    .optional()
    .default(""),
});

function selectedSkills(form: FormData) {
  const raw = input(form, "selectedGoals");
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    throw new FormError("Dữ liệu mục tiêu gửi lên không hợp lệ.");
  }
  const parsedList = z
    .array(selectedGoalSchema)
    .min(1, "Hãy chọn ít nhất 1 mục tiêu gợi ý trước khi lưu.")
    .safeParse(parsedJson);
  if (!parsedList.success) {
    throw new FormError(parsedList.error.issues[0]?.message ?? "Hãy kiểm tra lại các mục tiêu đã chọn.");
  }
  return parsedList.data;
}

export async function saveSelectedGoals(jobId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(`/jobs/${jobId}/goals`);
  try {
    const criterionId = input(form, "criterion");
    const selected = criterionId ? [] : selectedSkills(form);
    const assessmentId = input(form, "assessment");
    await db.$transaction(async (tx) => {
      // Serialize new branches with completion of the last active level.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
      const job = await tx.jobPosting.findFirst({
        where: { id: jobId, ...visibleJobsWhere(user.id) },
        select: { title: true },
      });
      if (!job) throw new FormError("Tin tuyển dụng này không còn tồn tại.");
      const assessment = await tx.matchAssessment.findFirst({
        where: { id: assessmentId, jobId, userId: user.id }, select: { items: true },
      });
      if (!assessment) throw new FormError("Hãy đối chiếu JD trước khi nhận bài học.");
      const items = itemSchema.parse(assessment.items);
      const criterion = items.find(item => item.id === criterionId);
      const task = criterion && criterionGoal(jobId, job.title, criterion);
      if (criterionId && !task) throw new FormError("Gợi ý đã thay đổi. Hãy mở lại kết quả đối chiếu.");
      const dueDate = input(form, "dueDate");
      if (task && dueDate && !validDueDate(dueDate)) throw new FormError("Hạn hoàn thành không hợp lệ (YYYY-MM-DD).");
      if (!task) {
        const suggested = generateGoalCandidates({ jobId, jobTitle: job.title, items });
        if (selected.some(goal => !suggested.missingSkills.includes(goal.targetSkill))) {
          throw new FormError("Gợi ý đã thay đổi. Hãy mở lại kết quả đối chiếu.");
        }
      }
      const requested = task ? [{ ...task, dueDate }] : selected;

      const existing = await tx.milestone.findMany({
        where: { userId: user.id },
        select: { title: true, type: true, targetSkill: true, jobId: true, status: true, learningDraft: true },
      });
      const parent = await tx.progressRecord.findFirst({
        where: { userId: user.id, kind: "MILESTONE", learningResult: { path: ["achievement", "completedAt"], not: Prisma.AnyNull } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { id: true },
      });
      const acceptedAt = new Date().toISOString();
      const active = existing.find(item => item.status === "OPEN" && readLevel(item.learningDraft));
      const stage = readLevel(active?.learningDraft)?.stage ?? randomUUID();
      const known = existing.map(({ title, type, targetSkill, jobId }) => ({ title, type, targetSkill, jobId }));
      const goals = requested.filter(goal => {
        const candidate = { ...goal, jobId };
        if (isDuplicateMilestone(known, candidate)) return false;
        known.push(candidate);
        return true;
      });
      if (!goals.length) throw new FormError("Bạn đã nhận các nhiệm vụ này.");
      await tx.milestone.createMany({
        data: goals.map(goal => ({
          userId: user.id, jobId, assessmentId: assessmentId || null,
          title: goal.title, type: goal.type, description: goal.description,
          successCriteria: goal.completionCriteria, rationale: goal.rationale,
          targetSkill: goal.targetSkill, dueDate: goal.dueDate || defaultDeadline(), learned: "",
          learningDraft: {
            level: {
              stage, acceptedAt, parentAchievementId: parent?.id ?? null, jobTitle: job.title, checked: [],
              steps: checklist(goal.type, goal.targetSkill, goal.completionCriteria),
            },
          },
        })),
      });
    });
  } catch (error) {
    return formFailure(error);
  }

  revalidatePath(`/jobs/${jobId}/goals`);
  revalidatePath("/journey");
  revalidatePath("/journeys");
  redirect("/journeys#learning-latest");
}
