import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { readProfile } from "@/backend/profile/ProfileData";
import { MatchingService, criteria, outcomes, requirementTypes, score } from "@/shared/matching/JobMatchingRules";
import { evaluateScheduleCompatibility } from "@/shared/matching/ScheduleMatcher";
import { PLAN_VARIANT, type ScheduleConflictReport } from "@/shared/planb/PlanBTypes";

export const itemSchema = z.array(
  z.object({
    id: z.string(),
    kind: z.enum(criteria),
    type: z.enum(requirementTypes),
    value: z.string(),
    outcome: z.enum(outcomes),
    sourceText: z.string().optional(),
    explanation: z.string().optional(),
    evidence: z.string().optional(),
    method: z.enum(["AUTOMATIC", "SELF"]).optional(),
  }),
);

export const scheduleReportSchema = z.object({
  status: z.enum(["COMPATIBLE", "CONFLICT", "NEEDS_CONFIRMATION"]),
  summary: z.string(),
  conflicts: z.array(
    z.object({
      kind: z.enum(["CLASS_OVERLAP", "OUTSIDE_AVAILABILITY", "INSUFFICIENT_SESSIONS", "MISSING_SCHEDULE"]),
      day: z.number().optional(),
      jobSlot: z.string().optional(),
      profileSlot: z.string().optional(),
      reason: z.string(),
    }),
  ),
});

export function parseScheduleReport(raw: unknown): ScheduleConflictReport | null {
  const parsed = scheduleReportSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export const noProfileRevision = new Date(0);
export const assessmentKey = (id: string, revision: number, updatedAt: Date | undefined) => ({
  jobId: id,
  planVariant: PLAN_VARIANT,
  jobRevision: revision,
  profileRevision: updatedAt ?? noProfileRevision,
});

export async function recordAssessment(jobId: string) {
  const [job, profile] = await Promise.all([
    db.jobPosting.findUnique({
      where: { id: jobId },
      include: { requirements: { orderBy: { order: "asc" } }, saved: true },
    }),
    readProfile(),
  ]);
  if (!job?.confirmedAt) return { job, profile, assessment: null, scheduleReport: null };
  const scheduleReport = evaluateScheduleCompatibility(profile, {
    requirements: job.requirements,
    sessionsPerWeek: job.sessionsPerWeek,
    schedule: job.schedule,
  });
  const key = assessmentKey(job.id, job.revision, profile?.updatedAt);
  let row = await db.matchAssessment.findFirst({
    where: key,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  if (!row) {
    const items = new MatchingService().assess(
      profile,
      job.requirements.map(({ id, type, kind, value, sourceText }) => ({ id, type, kind, value, sourceText })),
    );
    row = await db.matchAssessment.create({
      data: { ...key, percent: score(items), items, scheduleReport },
    });
  }
  return {
    job,
    profile,
    scheduleReport: parseScheduleReport(row.scheduleReport) ?? scheduleReport,
    assessment: { ...row, items: itemSchema.parse(row.items) },
  };
}

export async function readAssessment(jobId: string, assessmentId: string) {
  const [row, profile] = await Promise.all([
    db.matchAssessment.findFirst({
      where: { id: assessmentId, jobId, planVariant: PLAN_VARIANT },
      include: { job: { include: { saved: true, requirements: { orderBy: { order: "asc" } } } } },
    }),
    readProfile(),
  ]);
  if (!row) return null;
  const fallbackSchedule = evaluateScheduleCompatibility(profile, {
    requirements: row.job.requirements,
    sessionsPerWeek: row.job.sessionsPerWeek,
    schedule: row.job.schedule,
  });
  return {
    job: row.job,
    profile,
    scheduleReport: parseScheduleReport(row.scheduleReport) ?? fallbackSchedule,
    assessment: { ...row, items: itemSchema.parse(row.items) },
  };
}

export async function readAssessmentHistory(jobId: string) {
  const rows = await db.matchAssessment.findMany({
    where: { jobId, planVariant: PLAN_VARIANT },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 25,
  });
  return rows.map((row) => ({
    id: row.id,
    percent: row.percent,
    note: row.note,
    createdAt: row.createdAt,
    items: itemSchema.parse(row.items),
  }));
}
