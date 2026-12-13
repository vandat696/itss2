"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input, long, required, validate } from "@/shared/FormValidation";
import { isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { completeMilestone, milestoneTypes, validDueDate } from "@/shared/milestones/MilestoneRules";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

const schema = z.object({
  title: required("Hãy nhập tên cột mốc."),
  description: long,
  completionCriteria: long,
  rationale: long,
  learned: long,
  type: z.enum(milestoneTypes),
  jobId: z.string().max(120).nullable(),
  dueDate: z.string().refine(validDueDate, "Hạn hoàn thành không hợp lệ.").nullable(),
});

export async function saveMilestone(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    const intent = input(form, "intent");
    if (intent === "delete" && id) {
      await db.milestone.delete({ where: { id } });
    } else {
      const data = validate(schema, {
        title: input(form, "title"),
        description: input(form, "description"),
        completionCriteria: input(form, "completionCriteria"),
        rationale: input(form, "rationale"),
        learned: input(form, "learned"),
        type: input(form, "type"),
        jobId: input(form, "job") || null,
        dueDate: input(form, "dueDate") || null,
      });
      await db.$transaction(async (tx) => {
        const previous = id ? await tx.milestone.findUnique({ where: { id } }) : null;
        if (id && !previous) throw new FormError("Cột mốc này không còn tồn tại.");
        if (!previous) {
          const existing = await tx.milestone.findMany({
            where: { planVariant: PLAN_VARIANT },
            select: { title: true, type: true, targetSkill: true, jobId: true },
          });
          if (isDuplicateMilestone(existing, { title: data.title, type: data.type, jobId: data.jobId })) {
            throw new FormError(`Cột mốc "${data.title}" đã tồn tại. Hãy chỉnh sửa cột mốc hiện có hoặc đặt tên khác.`);
          }
        }
        const completion = intent === "complete" ? completeMilestone(previous?.completedAt ?? null, new Date()) : null;
        const fields = completion
          ? { ...data, status: completion.status, completedAt: completion.completedAt }
          : { ...data, status: previous?.status ?? ("OPEN" as const) };
        if (previous) {
          await tx.milestone.update({ where: { id }, data: fields });
        } else {
          await tx.milestone.create({ data: { ...fields, planVariant: PLAN_VARIANT } });
        }
        if (completion?.recordCompletion) {
          await tx.progressRecord.create({
            data: { kind: "MILESTONE", title: data.title, detail: data.learned || "Đã hoàn thành cột mốc." },
          });
        }
      });
    }
  } catch (error) {
    return formFailure(error);
  }
  redirect("/journey");
}
