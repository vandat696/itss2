"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input } from "@/shared/FormValidation";
import { profileId, readProfile } from "@/backend/profile/ProfileData";
import {
  MatchingService,
  outcomes,
  Outcome,
  score,
  selfAssessmentExplanation,
} from "@/shared/matching/JobMatchingRules";
import { evaluateScheduleCompatibility } from "@/shared/matching/ScheduleMatcher";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";
import { itemSchema, noProfileRevision } from "./AssessmentData";

export async function updateAssessment(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  let jobId: string;
  const save = input(form, "intent") === "save";
  try {
    jobId = await db.$transaction(async (tx) => {
      const row = await tx.matchAssessment.findUnique({ where: { id }, include: { job: true } });
      if (!row) throw new FormError("Không tìm thấy kết quả đánh giá.");
      const profile = await tx.studentProfile.findUnique({ where: { id: profileId } });
      if (
        row.jobRevision !== row.job.revision ||
        row.profileRevision.getTime() !== (profile?.updatedAt ?? noProfileRevision).getTime()
      ) {
        throw new FormError("Dữ liệu đã thay đổi. Hãy mở kết quả hiện tại để chỉnh sửa.");
      }
      const items = itemSchema.parse(row.items).map((item) => {
        if (item.type === "UNCLEAR") return item;
        const selected = input(form, `outcome-${item.id}`) as Outcome;
        if (!outcomes.includes(selected)) throw new FormError("Hãy kiểm tra trạng thái của từng tiêu chí.");
        return selected === item.outcome
          ? item
          : { ...item, outcome: selected, method: "SELF" as const, explanation: selfAssessmentExplanation(selected) };
      });
      await tx.matchAssessment.update({ where: { id }, data: { percent: score(items), items } });
      if (save) await tx.savedJob.upsert({ where: { jobId: row.jobId }, create: { jobId: row.jobId }, update: {} });
      return row.jobId;
    });
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath("/journey");
  redirect(`/jobs/${jobId}/match${save ? "?saved=1" : "?updated=1"}`);
}

export async function reassessWithNote(jobId: string, _: ActionState, form: FormData): Promise<ActionState> {
  let createdId = "";
  try {
    const note = input(form, "note").trim();
    if (note.length > 500) {
      throw new FormError("Ghi chú thông tin mới từ doanh nghiệp tối đa 500 ký tự.");
    }
    const [job, profile] = await Promise.all([
      db.jobPosting.findUnique({
        where: { id: jobId },
        include: { requirements: { orderBy: { order: "asc" } } },
      }),
      readProfile(),
    ]);
    if (!job) throw new FormError("Tin tuyển dụng này không còn tồn tại.");
    if (!job.confirmedAt) throw new FormError("Hãy xác nhận yêu cầu tuyển dụng trước khi đối chiếu lại.");

    const items = new MatchingService().assess(
      profile,
      job.requirements.map(({ id, type, kind, value, sourceText }) => ({ id, type, kind, value, sourceText })),
    );
    const scheduleReport = evaluateScheduleCompatibility(profile, {
      requirements: job.requirements,
      sessionsPerWeek: job.sessionsPerWeek,
      schedule: job.schedule,
    });

    const created = await db.matchAssessment.create({
      data: {
        jobId: job.id,
        planVariant: PLAN_VARIANT,
        jobRevision: job.revision,
        profileRevision: profile?.updatedAt ?? noProfileRevision,
        percent: score(items),
        items,
        scheduleReport,
        note: note || "Đối chiếu lại với dữ liệu hồ sơ/JD mới nhất",
      },
    });
    createdId = created.id;
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath(`/jobs/${jobId}/match`);
  revalidatePath("/journey");
  redirect(`/jobs/${jobId}/match?assessment=${createdId}&reassessed=1`);
}
