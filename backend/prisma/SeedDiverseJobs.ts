import { PrismaClient } from "@prisma/client";
import { commonDemoJobs, createJobApiSchema, findDuplicateJob } from "../../shared/jobs/CommonDemoJobs";
import { diverseSeedJobs } from "../../shared/jobs/DiverseSeedJobs";

const db = new PrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;

function validateSeedData() {
  const seen = [...commonDemoJobs];
  const ids = new Set(commonDemoJobs.map((job) => job.id));

  for (const job of diverseSeedJobs) {
    if (ids.has(job.id)) {
      throw new Error(`Trùng mã JD: ${job.id}`);
    }
    ids.add(job.id);

    const parsed = createJobApiSchema.safeParse({
      title: job.title,
      company: job.company,
      major: job.major,
      type: job.type,
      description: job.description,
      jdText: job.jdText,
      schedule: job.schedule,
      sessionsPerWeek: job.sessionsPerWeek,
      experience: job.experience,
      sourceUrl: job.sourceUrl,
      requirements: job.criteria.map(([type, kind, value, sourceText]) => ({
        type,
        kind,
        value,
        sourceText: sourceText ?? "",
        reviewed: true,
      })),
    });

    if (!parsed.success) {
      throw new Error(`JD ${job.id} không hợp lệ: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
    }

    for (const [, , value, sourceText] of job.criteria) {
      if (sourceText && !job.jdText.includes(sourceText)) {
        throw new Error(`JD ${job.id}: sourceText không nằm trong jdText cho tiêu chí "${value}"`);
      }
    }

    const dup = findDuplicateJob(seen, job);
    if (dup) {
      throw new Error(`JD ${job.id} (${job.title} - ${job.company}) bị trùng với ${dup.id}`);
    }
    seen.push(job);
  }
}

async function seedDiverseJobs() {
  validateSeedData();

  const now = Date.now();
  let createdCount = 0;
  let updatedCount = 0;

  for (const { criteria, daysAgo, externalLocation, externalSkills, ...job } of diverseSeedJobs) {
    const postedAt = new Date(now - daysAgo * DAY_MS);
    const requirementsData = criteria.map(([type, kind, value, sourceText], order) => ({
      type,
      kind,
      value,
      sourceText: sourceText ?? "",
      reviewed: true,
      order,
    }));

    const existing = await db.jobPosting.findUnique({
      where: { id: job.id },
      select: { id: true },
    });

    await db.jobPosting.upsert({
      where: { id: job.id },
      update: {
        title: job.title,
        company: job.company,
        major: job.major,
        type: job.type,
        description: job.description,
        jdText: job.jdText,
        schedule: job.schedule,
        sessionsPerWeek: job.sessionsPerWeek,
        experience: job.experience,
        sourceUrl: job.sourceUrl,
        externalLocation,
        externalSkills: [...externalSkills],
        externalListed: true,
        postedAt,
        userId: null,
        sample: true,
        confirmedAt: postedAt,
        requirements: {
          deleteMany: {},
          create: requirementsData,
        },
      },
      create: {
        ...job,
        externalLocation,
        externalSkills: [...externalSkills],
        externalListed: true,
        postedAt,
        userId: null,
        sample: true,
        confirmedAt: postedAt,
        requirements: {
          create: requirementsData,
        },
      },
    });

    if (existing) {
      updatedCount += 1;
    } else {
      createdCount += 1;
    }
  }

  console.log(
    `Đã seed xong ${diverseSeedJobs.length} JD đa dạng (tạo mới: ${createdCount}, cập nhật: ${updatedCount}).`,
  );
}

seedDiverseJobs()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
