"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { readSkills, ratedSkills } from "@/shared/profile/SkillRatings";
import { normalizeSkills } from "@/backend/profile/ProfileService";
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

export async function promotePracticedSkill(rawSkill: string): Promise<ActionState> {
  const user = await requireUser("/journey");
  const skill = rawSkill.trim();
  if (!skill) return { error: "Kỹ năng không hợp lệ." };
  try {
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
      const profile = await tx.studentProfile.findUnique({
        where: { userId: user.id },
        select: { id: true, skills: true },
      });
      if (!profile) {
        throw new FormError("Hãy tạo hồ sơ năng lực trước khi thêm kỹ năng.");
      }
      const { skills: currentSkills, skillRatings } = readSkills(profile.skills);
      const updatedSkills = normalizeSkills([...currentSkills, skill]);
      if (updatedSkills.length === currentSkills.length) return;
      await tx.studentProfile.update({
        where: { id: profile.id },
        data: { skills: ratedSkills(updatedSkills, skillRatings) },
      });
      await tx.progressRecord.create({
        data: {
          userId: user.id,
          profileId: profile.id,
          kind: "PROFILE",
          title: "Cập nhật hồ sơ năng lực",
          detail: `Thêm kỹ năng đã luyện: ${skill}`,
          skills: updatedSkills,
        },
      });
    });
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath("/journey");
  revalidatePath("/journeys");
  revalidatePath("/profile");
  return {};
}
