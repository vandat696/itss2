import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { itemSchema, noProfileRevision } from "@/backend/matching/AssessmentData";
import { readProfile } from "@/backend/profile/ProfileData";
import { classifyEvaluatedItems, evaluateCriteriaWithEvidence } from "@/shared/matching/EvaluationSummary";
import { evaluateScheduleCompatibility } from "@/shared/matching/ScheduleMatcher";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

export const dynamic = "force-dynamic";

const evaluateBodySchema = z.object({
  jobId: z.string().trim().min(1, "Thiếu mã tin tuyển dụng (jobId)."),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional().default(""),
  persist: z.boolean().optional().default(true),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId")?.trim();
    if (!jobId) {
      return Response.json({ error: "Vui lòng truyền tham số jobId." }, { status: 400 });
    }
    const assessments = await db.matchAssessment.findMany({
      where: { jobId, planVariant: PLAN_VARIANT },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 20,
    });
    const parsed = assessments.map((row) => {
      const items = itemSchema.parse(row.items);
      return {
        assessmentId: row.id,
        jobId: row.jobId,
        note: row.note,
        createdAt: row.createdAt.toISOString(),
        ...classifyEvaluatedItems(items),
      };
    });
    return Response.json({
      jobId,
      count: parsed.length,
      latest: parsed[0] ?? null,
      history: parsed,
    });
  } catch {
    return Response.json({ error: "Không thể tải lịch sử đánh giá độ phù hợp." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = evaluateBodySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu yêu cầu đánh giá không hợp lệ." },
        { status: 400 },
      );
    }

    const { jobId, note, persist } = parsed.data;
    const [job, profile] = await Promise.all([
      db.jobPosting.findUnique({
        where: { id: jobId },
        include: { requirements: { orderBy: { order: "asc" } } },
      }),
      readProfile(),
    ]);

    if (!job) {
      return Response.json({ error: "Không tìm thấy tin tuyển dụng này." }, { status: 404 });
    }
    if (!job.confirmedAt) {
      return Response.json(
        { error: "Tin tuyển dụng chưa được xác nhận điều kiện. Hãy kiểm tra và xác nhận điều kiện JD trước khi đánh giá." },
        { status: 400 },
      );
    }

    const evaluation = evaluateCriteriaWithEvidence(
      profile,
      job.requirements.map(({ id, type, kind, value, sourceText }) => ({
        id,
        type,
        kind,
        value,
        sourceText,
      })),
    );
    const scheduleReport = evaluateScheduleCompatibility(profile, {
      requirements: job.requirements,
      sessionsPerWeek: job.sessionsPerWeek,
      schedule: job.schedule,
    });

    let assessmentId = "preview";
    let createdAt = new Date().toISOString();

    if (persist) {
      const row = await db.matchAssessment.create({
        data: {
          jobId: job.id,
          planVariant: PLAN_VARIANT,
          jobRevision: job.revision,
          profileRevision: profile?.updatedAt ?? noProfileRevision,
          percent: evaluation.percent,
          items: evaluation.items,
          scheduleReport,
          note,
        },
      });
      assessmentId = row.id;
      createdAt = row.createdAt.toISOString();
    }

    return Response.json(
      {
        assessmentId,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        note,
        createdAt,
        scheduleReport,
        ...evaluation,
      },
      { status: persist ? 201 : 200 },
    );
  } catch {
    return Response.json({ error: "Chưa thể thực hiện đánh giá độ phù hợp lúc này." }, { status: 500 });
  }
}
