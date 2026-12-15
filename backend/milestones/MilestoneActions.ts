"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input, long, required, validate } from "@/shared/FormValidation";
import { completeMilestone, milestoneTypes, validDueDate } from "@/shared/milestones/MilestoneRules";

const schema = z.object({
  title: required("Hãy nhập tên cột mốc."), description: long, learned: long,
  type: z.enum(milestoneTypes), jobId: z.string().max(120).nullable(),
  dueDate: z.string().refine(validDueDate, "Hạn hoàn thành không hợp lệ.").nullable(),
});

export async function saveMilestone(id: string, draft: { journeyId?: string; assessmentId?: string }, _: ActionState, form: FormData): Promise<ActionState> {
  let journeyId: string | null = null;
  try {
    const intent = input(form, "intent");
    if (intent === "delete" && id) {
      ({ journeyId } = await db.milestone.delete({ where: { id } }));
    } else {
      const data = validate(schema, {
        title: input(form, "title"), description: input(form, "description"), learned: input(form, "learned"),
        type: input(form, "type"), jobId: input(form, "job") || null,
        dueDate: input(form, "dueDate") || null,
      });
      journeyId = await db.$transaction(async (tx) => {
        const previous = id ? await tx.milestone.findUnique({ where: { id } }) : null;
        if (id && !previous) throw new FormError("Cột mốc này không còn tồn tại.");
        const destination = previous ? previous.journeyId : draft.journeyId ?? null;
        if (!previous && destination && !await tx.careerJourney.findUnique({ where: { id: destination }, select: { id: true } })) {
          throw new FormError("Hành trình này không còn tồn tại.");
        }
        const sourceId = previous ? previous.assessmentId : draft.assessmentId;
        const source = sourceId && data.jobId ? await tx.matchAssessment.findFirst({
          where: { id: sourceId, jobId: data.jobId }, select: { id: true },
        }) : null;
        const completion = intent === "complete" ? completeMilestone(previous?.completedAt ?? null, new Date()) : null;
        const fields = { ...data, assessmentId: source?.id ?? null };
        let recordCompletion = Boolean(completion?.recordCompletion);
        if (!previous) {
          await tx.milestone.create({ data: { ...fields, journeyId: destination, ...(completion && { status: completion.status, completedAt: completion.completedAt }) } });
        } else if (completion?.recordCompletion) {
          const changed = await tx.milestone.updateMany({
            where: { id, completedAt: null }, data: { ...fields, status: completion.status, completedAt: completion.completedAt },
          });
          recordCompletion = changed.count > 0;
        } else {
          await tx.milestone.update({ where: { id }, data: fields });
        }
        if (recordCompletion) await tx.progressRecord.create({
          data: { kind: "MILESTONE", title: data.title, detail: data.learned || "Đã hoàn thành cột mốc." },
        });
        return destination;
      });
    }
  } catch (error) {
    return formFailure(error);
  }
  redirect(journeyId ? `/journeys/${journeyId}` : "/journey");
}
