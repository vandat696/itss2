"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input, long, required, short, validate } from "@/shared/FormValidation";
import { isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { milestoneTypes, validDueDate } from "@/shared/milestones/MilestoneRules";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

const selectedGoalSchema = z.object({
  title: required("Tên mục tiêu không được để trống."),
  type: z.enum(milestoneTypes),
  dueDate: z
    .string()
    .trim()
    .refine((value) => !value || validDueDate(value), "Hạn hoàn thành không hợp lệ.")
    .transform((value) => value || null),
  completionCriteria: long.min(1, "Hãy nhập tiêu chí hoàn thành đo lường được cho từng mục tiêu đã chọn."),
  rationale: long.optional().default(""),
  description: long.optional().default(""),
  targetSkill: short.optional().default(""),
});

const batchSchema = z.array(selectedGoalSchema).min(1, "Hãy chọn ít nhất một mục tiêu gợi ý để lưu.").max(20);

export async function saveSelectedGoals(jobId: string, _: ActionState, form: FormData): Promise<ActionState> {
  let savedCount = 0;
  try {
    const raw = input(form, "selectedGoals");
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      throw new FormError("Dữ liệu mục tiêu được chọn không hợp lệ.");
    }

    const goals = validate(batchSchema, parsedJson);

    await db.$transaction(async (tx) => {
      const existing = await tx.milestone.findMany({
        where: { planVariant: PLAN_VARIANT },
        select: { id: true, title: true, type: true, targetSkill: true, jobId: true },
      });

      const workingList = [...existing];
      for (const goal of goals) {
        const candidate = {
          title: goal.title,
          type: goal.type,
          targetSkill: goal.targetSkill,
          jobId: jobId || null,
        };
        if (isDuplicateMilestone(workingList, candidate)) {
          throw new FormError(`Mục tiêu "${goal.title}" bị trùng với một mục tiêu đang có. Hãy bỏ chọn hoặc đổi tên.`);
        }
        workingList.push({ id: "pending", ...candidate });
      }

      for (const goal of goals) {
        await tx.milestone.create({
          data: {
            planVariant: PLAN_VARIANT,
            title: goal.title,
            type: goal.type,
            status: "OPEN",
            completedAt: null,
            dueDate: goal.dueDate,
            completionCriteria: goal.completionCriteria,
            rationale: goal.rationale,
            description: goal.description,
            targetSkill: goal.targetSkill,
            learned: "",
            jobId: jobId || null,
          },
        });
        savedCount += 1;
      }
    });
  } catch (error) {
    return formFailure(error);
  }

  revalidatePath("/journey");
  revalidatePath(`/jobs/${jobId}/goals`);
  redirect(`/journey?goalsSaved=${savedCount}#milestone-list`);
}
