"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input } from "@/shared/FormValidation";
import { growthRecordSchema } from "@/shared/journey/GrowthRecordRules";

export async function saveGrowthRecord(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const rawSkills = input(form, "skillsGained")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const parsed = growthRecordSchema.safeParse({
      title: input(form, "title"),
      knowledge: input(form, "knowledge"),
      skillsGained: rawSkills,
      experienceGained: input(form, "experienceGained"),
      projectsGained: input(form, "projectsGained"),
      evidenceUrl: input(form, "evidenceUrl"),
      achievedOn: input(form, "achievedOn"),
      milestoneId: input(form, "milestoneId"),
      jobId: input(form, "jobId"),
    });

    if (!parsed.success) {
      throw new FormError(parsed.error.issues[0]?.message ?? "Dữ liệu thành quả chưa hợp lệ.");
    }

    const data = parsed.data;
    await db.$transaction(async (tx) => {
      await tx.growthRecord.create({
        data: {
          title: data.title,
          knowledge: data.knowledge,
          skillsGained: data.skillsGained,
          experienceGained: data.experienceGained,
          projectsGained: data.projectsGained,
          evidenceUrl: data.evidenceUrl,
          achievedOn: data.achievedOn,
          milestoneId: data.milestoneId,
          jobId: data.jobId,
        },
      });
    });
  } catch (error) {
    return formFailure(error);
  }

  revalidatePath("/journey");
  redirect("/journey#growth-timeline");
}

export async function deleteGrowthRecord(id: string) {
  await db.growthRecord.deleteMany({ where: { id } });
  revalidatePath("/journey");
}
