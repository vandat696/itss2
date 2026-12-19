"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { ActionState, FormError, formFailure, input } from "@/shared/FormValidation";
import { growthRecordSchema } from "@/shared/journey/GrowthRecordRules";

export async function saveGrowthRecord(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/journey");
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
      if (data.milestoneId) {
        const ownedMilestone = await tx.milestone.findFirst({
          where: { id: data.milestoneId, userId: user.id },
          select: { id: true },
        });
        if (!ownedMilestone) throw new FormError("Cột mốc liên kết không tồn tại.");
      }
      if (data.jobId) {
        const visibleJob = await tx.jobPosting.findFirst({
          where: { id: data.jobId, ...visibleJobsWhere(user.id) },
          select: { id: true },
        });
        if (!visibleJob) throw new FormError("Tin tuyển dụng liên kết không tồn tại.");
      }
      await tx.growthRecord.create({
        data: {
          userId: user.id,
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
  revalidatePath("/journeys");
  redirect("/journey#growth-timeline");
}

export async function deleteGrowthRecord(id: string) {
  const user = await requireUser("/journey");
  await db.growthRecord.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/journey");
  revalidatePath("/journeys");
}
