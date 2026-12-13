import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { readProfile } from "@/backend/profile/ProfileData";
import { MatchingService, criteria, outcomes, requirementTypes, score } from "@/shared/matching/JobMatchingRules";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

export const itemSchema = z.array(z.object({
  id: z.string(),
  kind: z.enum(criteria),
  type: z.enum(requirementTypes),
  value: z.string(),
  outcome: z.enum(outcomes),
  sourceText: z.string().optional(),
  explanation: z.string().optional(),
  evidence: z.string().optional(),
  method: z.enum(["AUTOMATIC", "SELF"]).optional(),
}));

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
  if (!job?.confirmedAt) return { job, profile, assessment: null };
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
      data: { ...key, percent: score(items), items },
    });
  }
  return { job, profile, assessment: { ...row, items: itemSchema.parse(row.items) } };
}

export async function readAssessment(jobId: string, assessmentId: string) {
  const [row, profile] = await Promise.all([
    db.matchAssessment.findFirst({
      where: { id: assessmentId, jobId, planVariant: PLAN_VARIANT },
      include: { job: { include: { saved: true } } },
    }),
    readProfile(),
  ]);
  if (!row) return null;
  return { job: row.job, profile, assessment: { ...row, items: itemSchema.parse(row.items) } };
}
