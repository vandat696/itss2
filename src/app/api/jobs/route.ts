import { db } from "@/backend/database/PrismaClient";
import { readJobs } from "@/backend/jobs/JobPostingQueries";
import { createJobApiSchema, findDuplicateJob } from "@/shared/jobs/CommonDemoJobs";
import { PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const jobs = await readJobs();
    return Response.json({
      planVariant: PLAN_VARIANT,
      total: jobs.length,
      sampleCount: jobs.filter((job) => job.sample).length,
      jobs,
    });
  } catch {
    return Response.json({ error: "Không thể tải danh sách tin tuyển dụng." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = createJobApiSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu tin tuyển dụng chưa hợp lệ." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const existingJobs = await readJobs();
    const duplicate = findDuplicateJob(existingJobs, {
      title: input.title,
      company: input.company,
      sourceUrl: input.sourceUrl,
      applyUrl: input.applyUrl,
    });
    if (duplicate) {
      return Response.json(
        {
          error: `Tin tuyển dụng bị trùng với "${duplicate.title} — ${duplicate.company}" (ID: ${duplicate.id}).`,
          duplicateId: duplicate.id,
        },
        { status: 409 },
      );
    }

    const created = await db.jobPosting.create({
      data: {
        title: input.title,
        company: input.company,
        major: input.major,
        type: input.type,
        description: input.description,
        jdText: input.jdText,
        schedule: input.schedule,
        sessionsPerWeek: input.sessionsPerWeek,
        experience: input.experience,
        sourceUrl: input.sourceUrl || null,
        applyUrl: input.applyUrl || input.sourceUrl || null,
        planVariant: PLAN_VARIANT,
        sample: false,
        requirements: {
          create: input.requirements.map((req, order) => ({
            type: req.type,
            kind: req.kind,
            value: req.value,
            sourceText: req.sourceText,
            reviewed: req.reviewed,
            order,
          })),
        },
      },
      include: { requirements: { orderBy: { order: "asc" } } },
    });

    return Response.json({ job: created }, { status: 201 });
  } catch {
    return Response.json({ error: "Chưa thể lưu tin tuyển dụng mới. Vui lòng thử lại." }, { status: 500 });
  }
}
