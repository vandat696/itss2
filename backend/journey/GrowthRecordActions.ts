"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, formFailure, input, validate } from "@/shared/FormValidation";
import { growthRecordSchema } from "@/shared/journey/GrowthRecordRules";
import { completeMilestone } from "@/shared/milestones/MilestoneRules";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

export async function saveGrowthRecord(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const rawSkills = input(form, "skillsGained")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const data = validate(growthRecordSchema, {
      title: input(form, "title"),
      knowledge: input(form, "knowledge"),
      skillsGained: rawSkills,
      experienceGained: input(form, "experienceGained"),
      evidenceUrl: input(form, "evidenceUrl"),
      achievedOn: input(form, "achievedOn"),
      milestoneId: input(form, "milestoneId"),
      jobId: input(form, "jobId"),
    });

    const alsoComplete = input(form, "completeMilestone") === "on";

    await db.$transaction(async (tx) => {
      await tx.growthRecord.create({
        data: {
          planVariant: PLAN_VARIANT,
          title: data.title,
          knowledge: data.knowledge,
          skillsGained: data.skillsGained,
          experienceGained: data.experienceGained,
          evidenceUrl: data.evidenceUrl,
          achievedOn: data.achievedOn,
          milestoneId: data.milestoneId,
          jobId: data.jobId,
        },
      });

      if (alsoComplete && data.milestoneId) {
        const milestone = await tx.milestone.findUnique({ where: { id: data.milestoneId } });
        if (milestone) {
          const completion = completeMilestone(milestone.completedAt, new Date());
          await tx.milestone.update({
            where: { id: milestone.id },
            data: {
              status: completion.status,
              completedAt: completion.completedAt,
              learned: milestone.learned || data.knowledge,
            },
          });
        }
      }

      await tx.progressRecord.create({
        data: {
          kind: "MILESTONE",
          title: `Ghi nhận thành quả: ${data.title}`,
          detail: data.knowledge,
          skills: data.skillsGained,
        },
      });
    });
  } catch (error) {
    return formFailure(error);
  }

  revalidatePath("/journey");
  redirect("/journey?growthSaved=1#growth-timeline");
}
