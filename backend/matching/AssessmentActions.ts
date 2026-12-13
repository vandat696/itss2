"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input } from "@/shared/FormValidation";
import { profileId } from "@/backend/profile/ProfileData";
import { outcomes, Outcome, score, selfAssessmentExplanation } from "@/shared/matching/JobMatchingRules";
import { itemSchema, noProfileRevision, recordAssessment } from "./AssessmentData";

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
  try {
    const note = input(form, "note").trim().slice(0, 500);
    const { job, assessment } = await recordAssessment(jobId, { note, forceNew: true });
    if (!job || !assessment) {
      throw new FormError("Hãy xác nhận các điều kiện của tin tuyển dụng trước khi lưu bản đối chiếu mới.");
    }
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath(`/jobs/${jobId}/match`);
  revalidatePath("/journey");
  redirect(`/jobs/${jobId}/match?updated=1#match-history`);
}
