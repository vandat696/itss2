"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input, long, required, short, validate } from "@/shared/FormValidation";
import { criteria, isSessionCount, parseSlot, requirementTypes } from "@/shared/matching/JobMatchingRules";
import { findDuplicateJob } from "@/shared/jobs/CommonDemoJobs";
import { jobTypes } from "@/shared/jobs/JobTypes";
import { readJob, visibleJobsWhere } from "./JobPostingQueries";

export async function compareJob(id: string, revision: number) {
  const user = await requireUser("/jobs");
  const job = await readJob(user.id, id);
  const encodedId = encodeURIComponent(id);
  if (!job) redirect("/jobs");
  if (job.revision !== revision) redirect(`/jobs?view=${encodedId}`);
  if (!job.confirmedAt && !job.sample) {
    if (job.requirements.some((item) => item.sourceText && (!item.reviewed || !job.jdText.includes(item.sourceText)))) {
      redirect(`/jobs?job=${encodedId}`);
    }
    const updated = await db.jobPosting.updateMany({
      where: { id, revision, userId: user.id },
      data: { confirmedAt: new Date() },
    });
    if (!updated.count) redirect(`/jobs?view=${encodedId}`);
  }
  const profile = await db.studentProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
  redirect(profile ? `/jobs/${encodedId}/match` : `/profile?job=${encodedId}`);
}

const requirementSchema = z
  .object({
    type: z.enum(requirementTypes),
    kind: z.enum(criteria),
    value: required("Hãy điền nội dung của từng yêu cầu."),
    sourceText: z.string().trim().max(1000),
    reviewed: z.boolean(),
  })
  .superRefine((item, context) => {
    if (item.type === "UNCLEAR") return;
    if (item.kind === "AVAILABILITY" && !parseSlot(item.value)) {
      context.addIssue({ code: "custom", message: "Lịch cần có dạng 2 09:00-12:00 (2–8, với 8 là Chủ nhật)." });
    }
    if (item.kind === "SESSIONS" && !isSessionCount(item.value)) {
      context.addIssue({ code: "custom", message: "Số buổi mỗi tuần cần là số nguyên từ 1 đến 7." });
    }
    if (item.kind === "EXPERIENCE" && !/^\d{1,3}$/.test(item.value)) {
      context.addIssue({ code: "custom", message: "Kinh nghiệm cần là số tháng nguyên từ 0 đến 999." });
    }
  });

const optionalHttpUrl = z.union([z.url({ protocol: /^https?$/ }).max(2048), z.literal("")]);

const jobSchema = z.object({
  title: required("Hãy nhập tên vị trí."),
  company: required("Hãy nhập tên doanh nghiệp."),
  major: short,
  type: z.enum(jobTypes),
  description: long,
  schedule: short,
  sessionsPerWeek: z.number().int().min(0).max(7).nullable().default(null),
  experience: short,
  jdText: z.string().max(20000, "JD tối đa 20.000 ký tự."),
  applyUrl: optionalHttpUrl,
  sourceUrl: optionalHttpUrl,
  requirements: z.array(requirementSchema).max(30),
});

export async function saveJob(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/jobs");
  let jobId: string;
  const confirm = input(form, "intent") === "confirm";
  try {
    const rawSessions = input(form, "sessionsPerWeek").trim();
    const sessionsPerWeek = rawSessions ? (/^\d+$/.test(rawSessions) ? Number(rawSessions) : NaN) : null;
    const { requirements, applyUrl, sourceUrl, ...fields } = validate(jobSchema, {
      title: input(form, "title"),
      company: input(form, "company"),
      major: input(form, "major"),
      type: input(form, "type"),
      description: input(form, "description"),
      schedule: input(form, "schedule"),
      sessionsPerWeek,
      experience: input(form, "experience"),
      applyUrl: input(form, "applyUrl").trim(),
      sourceUrl: input(form, "sourceUrl").trim(),
      jdText: input(form, "jdText"),
      requirements: form.getAll("criterion").map((kind, index) => ({
        kind,
        type: form.getAll("category")[index],
        value: form.getAll("value")[index],
        sourceText: form.getAll("sourceText")[index] ?? "",
        reviewed: form.getAll("reviewed")[index] === "true",
      })),
    });
    if (confirm && requirements.some((item) => item.sourceText && !item.reviewed)) {
      throw new FormError("Hãy kiểm tra và xác nhận từng tiêu chí được gợi ý từ JD trước khi đánh giá.");
    }
    if (confirm && requirements.some((item) => item.sourceText && !fields.jdText.includes(item.sourceText))) {
      throw new FormError(
        "Một số đoạn trích không còn nằm trong JD gốc. Hãy xóa các mục không còn đúng và gợi ý lại từ JD mới trước khi đánh giá.",
      );
    }

    const existingJobs = await db.jobPosting.findMany({
      where: visibleJobsWhere(user.id),
      select: { id: true, title: true, company: true, sourceUrl: true, applyUrl: true },
    });
    const duplicate = findDuplicateJob(existingJobs, {
      id: id || undefined,
      title: fields.title,
      company: fields.company,
      sourceUrl: sourceUrl || null,
      applyUrl: applyUrl || null,
    });
    if (duplicate) {
      throw new FormError(
        `Tin tuyển dụng "${duplicate.title}" (${duplicate.company}) đã tồn tại trong danh sách. Hãy mở tin đó để cập nhật thay vì tạo trùng.`,
      );
    }

    const data = {
      ...fields,
      applyUrl: applyUrl || null,
      sourceUrl: sourceUrl || null,
      confirmedAt: confirm ? new Date() : null,
    };
    const rows = requirements.map((item, order) => ({ ...item, order }));
    const job = await db.$transaction(async (tx) => {
      if (!id) {
        return tx.jobPosting.create({
          data: { ...data, userId: user.id, sample: false, requirements: { create: rows } },
        });
      }
      const previous = await tx.jobPosting.findFirst({
        where: { id, ...visibleJobsWhere(user.id) },
        include: { requirements: { orderBy: { order: "asc" } } },
      });
      if (!previous) throw new FormError("Tin tuyển dụng này không còn tồn tại.");
      const changed =
        Object.entries(fields).some(([key, value]) => previous[key as keyof typeof fields] !== value) ||
        data.applyUrl !== previous.applyUrl ||
        data.sourceUrl !== previous.sourceUrl ||
        rows.length !== previous.requirements.length ||
        rows.some((row, index) => {
          const old = previous.requirements[index];
          return (
            old.type !== row.type ||
            old.kind !== row.kind ||
            old.value !== row.value ||
            old.sourceText !== row.sourceText ||
            old.reviewed !== row.reviewed
          );
        });

      // Shared sample jobs stay immutable for other accounts: copy-on-write when edited.
      if (previous.sample && previous.userId === null) {
        if (!changed) return previous;
        return tx.jobPosting.create({
          data: { ...data, userId: user.id, sample: false, requirements: { create: rows } },
        });
      }

      if (!changed) {
        return tx.jobPosting.update({
          where: { id },
          data: { confirmedAt: confirm ? new Date() : previous.confirmedAt },
        });
      }
      return tx.jobPosting.update({
        where: { id },
        data: { ...data, revision: { increment: 1 }, requirements: { deleteMany: {}, create: rows } },
      });
    });
    jobId = job.id;
  } catch (error) {
    return formFailure(error);
  }
  redirect(confirm ? `/jobs/${jobId}/match` : `/jobs?job=${jobId}`);
}
