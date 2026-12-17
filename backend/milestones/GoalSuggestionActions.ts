"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { ActionState, FormError, formFailure, input, long, required, short } from "@/shared/FormValidation";
import { isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { milestoneTypes, validDueDate } from "@/shared/milestones/MilestoneRules";

const selectedGoalSchema = z.object({
  title: required("Tên mục tiêu không được để trống."),
  type: z.enum(milestoneTypes),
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

export async function saveSelectedGoals(jobId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(`/jobs/${jobId}/goals`);
  try {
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

    if (jobId) {
      const visibleJob = await db.jobPosting.findFirst({
        where: { id: jobId, ...visibleJobsWhere(user.id) },
        select: { id: true },
      });
      if (!visibleJob) throw new FormError("Tin tuyển dụng này không còn tồn tại.");
    }

    const existing = await db.milestone.findMany({
      where: { userId: user.id },
      select: { title: true, type: true, targetSkill: true, jobId: true },
    });

    const toCreate: z.infer<typeof selectedGoalSchema>[] = [];
    const workingExisting = [...existing];

    for (const candidate of parsedList.data) {
      const check = {
        title: candidate.title,
        type: candidate.type,
        targetSkill: candidate.targetSkill,
        jobId: jobId || null,
      };
      if (isDuplicateMilestone(workingExisting, check)) continue;
      workingExisting.push(check);
      toCreate.push(candidate);
    }

    if (toCreate.length === 0) {
      throw new FormError("Tất cả các mục tiêu bạn chọn đã tồn tại trong danh sách cột mốc hiện tại.");
    }

    await db.$transaction(
      toCreate.map((goal) =>
        db.milestone.create({
          data: {
            userId: user.id,
            title: goal.title,
            description: goal.description,
            successCriteria: goal.completionCriteria,
            rationale: goal.rationale,
            targetSkill: goal.targetSkill,
            type: goal.type,
            status: "OPEN",
            learned: "",
            dueDate: goal.dueDate || null,
            jobId: jobId || null,
          },
        }),
      ),
    );
  } catch (error) {
    return formFailure(error);
  }

  revalidatePath("/journey");
  redirect("/journey#milestones");
}
