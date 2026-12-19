import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { createJobApiSchema, findDuplicateJob } from "@/shared/jobs/CommonDemoJobs";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleApi(async () => {
    const user = await requireApiUser();
    const jobs = await db.jobPosting.findMany({
      where: { ...visibleJobsWhere(user.id), externalListed: true },
      include: { requirements: { orderBy: { order: "asc" } } },
      orderBy: [{ sample: "desc" }, { updatedAt: "desc" }],
    });
    return json({
      count: jobs.length,
      jobs,
    });
  });

export const POST = (request: Request) =>
  handleApi(async () => {
    const user = await requireApiUser();
    const body = await readJson(request);
    const parsed = createJobApiSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Dữ liệu tin tuyển dụng chưa hợp lệ.", 400);
    }

    const input = parsed.data;
    const existing = await db.jobPosting.findMany({
      where: { ...visibleJobsWhere(user.id), externalSource: null },
      select: { id: true, title: true, company: true, sourceUrl: true, applyUrl: true },
    });
    const duplicate = findDuplicateJob(existing, {
      title: input.title,
      company: input.company,
      sourceUrl: input.sourceUrl || null,
      applyUrl: input.applyUrl || null,
    });
    if (duplicate) {
      throw new ApiError(
        `Tin tuyển dụng "${duplicate.title}" (${duplicate.company}) đã tồn tại. Không thể lưu trùng lặp.`,
        409,
      );
    }

    const created = await db.jobPosting.create({
      data: {
        userId: user.id,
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
        applyUrl: input.applyUrl || null,
        companyUrl: input.companyUrl || null,
        sample: false,
        requirements: {
          create: input.requirements.map((item, order) => ({
            type: item.type,
            kind: item.kind,
            value: item.value,
            sourceText: item.sourceText,
            reviewed: item.reviewed,
            order,
          })),
        },
      },
      include: { requirements: { orderBy: { order: "asc" } } },
    });

    return json({ job: created }, 201);
  });
