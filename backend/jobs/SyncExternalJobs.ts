import { PrismaClient } from "@prisma/client";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import { readBoschJobDetail, readBoschJobs, readJobicyJobs, type ExternalJob } from "./ExternalJobSources";

const sources = {
  bosch: { name: "Bosch Careers", read: readBoschJobs },
  jobicy: { name: "Jobicy", read: readJobicyJobs },
};

async function addBoschDetails(jobs: ExternalJob[]) {
  let hydrated = 0;
  for (const job of jobs) {
    await delay(350);
    try {
      const detail = await readBoschJobDetail(job.externalId);
      if (!detail) continue;
      job.detail = detail;
      hydrated++;
    } catch (error) {
      console.error(`Bosch Careers · Dừng tải chi tiết. ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
      break;
    }
  }
  console.error(`Bosch Careers · Đã đọc chi tiết ${hydrated}/${jobs.length} tin.`);
}

async function main() {
  const { values } = parseArgs({ options: {
    "dry-run": { type: "boolean" },
    source: { type: "string" },
  } });
  const selected = Object.entries(sources).filter(([key]) => !values.source || values.source === key);
  if (!selected.length) throw new Error("Dùng --source bosch hoặc --source jobicy.");

  const db = values["dry-run"] ? null : new PrismaClient();
  const exportRows = [];
  try {
    for (const [key, source] of selected) {
      try {
        const jobs = await source.read();
        if (key === "bosch") await addBoschDetails(jobs);
        const externalSource = source.name;
        if (!db) {
          exportRows.push(...jobs.map(job => ({ externalSource, ...job })));
        } else {
          const confirmedAt = new Date();
          await db.$transaction(async tx => {
            await tx.jobPosting.updateMany({
              where: { externalSource, externalListed: true, externalId: { notIn: jobs.map(job => job.externalId) } },
              data: { externalListed: false },
            });
            for (const { detail, ...job } of jobs) {
              const key = { externalSource, externalId: job.externalId };
              const { criteria, ...excerpts } = detail ?? {};
              const data = { ...job, ...excerpts, externalListed: true, applyUrl: job.sourceUrl };
              const previous = criteria ? await tx.jobPosting.findUnique({
                where: { externalSource_externalId: key },
                select: { requirements: { orderBy: { order: "asc" }, select: { kind: true, type: true, value: true } } },
              }) : null;
              const next = criteria?.map((item, order) => ({ ...item, order }));
              const criteriaChanged = Boolean(criteria && previous && (
                criteria.length !== previous.requirements.length || criteria.some((item, index) => {
                  const existing = previous.requirements[index];
                  return item.kind !== existing.kind || item.type !== existing.type || item.value !== existing.value;
                })
              ));
              await tx.jobPosting.upsert({
                where: { externalSource_externalId: key },
                update: { ...data, ...(criteriaChanged && { revision: { increment: 1 }, requirements: { deleteMany: {}, create: next } }) },
                create: {
                  description: "", ...data, externalSource, confirmedAt, major: "", schedule: "", experience: "",
                  requirements: { create: next },
                },
              });
            }
          }, { isolationLevel: "Serializable", timeout: 30_000 });
        }
        console.error(`${externalSource} · ${jobs.length} tin phù hợp${db ? " đã đồng bộ" : ""}.`);
      } catch (error) {
        console.error(`${source.name} · ${error instanceof Error ? error.message : String(error)}`);
        process.exitCode = 1;
      }
    }
    if (!db) console.log(JSON.stringify(exportRows, null, 2));
  } finally {
    await db?.$disconnect();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
