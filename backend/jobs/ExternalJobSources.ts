import { z } from "zod";
import type { JobType } from "@prisma/client";
import { Parser } from "htmlparser2";
import { extractSkillsFromText } from "@/shared/matching/SkillDictionary";
import { extractRequirements } from "@/shared/jobs/JobRequirementExtraction";
import type { Requirement } from "@/shared/matching/JobMatchingRules";
import { dedupeNormalizedRequirements } from "@/shared/matching/SkillNormalizer";

export type ExternalJob = {
  externalId: string;
  title: string;
  company: string;
  type: JobType;
  externalLocation: string | null;
  postedAt: Date;
  sourceUrl: string;
  companyUrl?: string;
  detail?: ExternalJobDetail;
};

type ExternalJobDetail = {
  description: string;
  externalQualifications: string | null;
  externalSkills: string[];
  criteria: Pick<Requirement, "kind" | "type" | "value">[];
};

const boschPostings = "https://api.smartrecruiters.com/v1/companies/BoschGroup/postings";

const name = z.string().trim().min(1);
const publishedDate = z.string().pipe(z.coerce.date());
const label = z.object({ id: z.string().optional(), label: z.string().optional() }).nullish();
const boschPage = z.object({
  offset: z.number().int().nonnegative(),
  totalFound: z.number().int().nonnegative(),
  content: z.array(z.object({
    id: z.string().regex(/^\d+$/),
    name,
    releasedDate: publishedDate,
    company: z.object({ name }),
    location: z.object({ country: z.string(), city: z.string().trim().nullish() }),
    visibility: z.literal("PUBLIC"),
    experienceLevel: label,
    typeOfEmployment: label,
  })),
});

const jobicyFeed = z.object({ jobs: z.array(z.object({
  id: z.number().int().positive(),
  jobTitle: name,
  companyName: name,
  pubDate: publishedDate,
  jobGeo: z.string().trim(),
  jobType: z.array(z.string()),
  url: z.url({ protocol: /^https$/, hostname: /^jobicy\.com$/ }),
})) });

const section = z.object({ text: z.string() }).nullish();
const boschDetail = z.object({
  id: z.string(),
  active: z.boolean(),
  visibility: z.literal("PUBLIC"),
  jobAd: z.object({ sections: z.object({ jobDescription: section, qualifications: section, additionalInformation: section }) }),
});

function studentJobType(labels: (string | undefined)[]): JobType | null {
  const kinds = labels.map(value => value?.trim().toLowerCase().replace(/[\s_]+/g, "-"));
  if (kinds.includes("internship") || kinds.includes("intern")) return "INTERNSHIP";
  if (kinds.includes("part-time")) return "PART_TIME";
  return null;
}

function requestFeed(url: URL, request: typeof fetch) {
  return request(url, {
    headers: { Accept: "application/json", "User-Agent": "MichiiJobs/1.0" },
    signal: AbortSignal.timeout(15_000),
    redirect: "error",
  });
}

async function readFeed(url: URL, request: typeof fetch) {
  const result = await requestFeed(url, request);
  if (!result.ok) throw new Error(`${url.hostname} trả HTTP ${result.status}.`);
  return result.json() as Promise<unknown>;
}

export async function readBoschJobs(request = fetch): Promise<ExternalJob[]> {
  const url = new URL(boschPostings);
  const limit = 100;
  url.search = new URLSearchParams({ country: "vn", destination: "PUBLIC", limit: String(limit) }).toString();
  const jobs: ExternalJob[] = [];
  const seen = new Set<string>();
  let total: number | undefined;

  for (let offset = 0; total === undefined || offset < total; offset += limit) {
    url.searchParams.set("offset", String(offset));
    const page = boschPage.parse(await readFeed(url, request));
    total ??= page.totalFound;
    if (page.offset !== offset || page.totalFound !== total || page.content.length !== Math.min(limit, total - offset)) {
      throw new Error("Danh sách Bosch thay đổi trong lúc tải. Hãy chạy lại lệnh đồng bộ.");
    }

    for (const item of page.content) {
      if (seen.has(item.id) || item.location.country.toLowerCase() !== "vn") {
        throw new Error("Danh sách Bosch trả về mã trùng hoặc tin ngoài Việt Nam.");
      }
      seen.add(item.id);
      const type = studentJobType([item.experienceLevel?.id, item.typeOfEmployment?.id, item.typeOfEmployment?.label]);
      if (!type) continue;
      jobs.push({
        externalId: item.id,
        title: item.name,
        company: item.company.name,
        type,
        externalLocation: item.location.city || "Việt Nam",
        postedAt: item.releasedDate,
        sourceUrl: `https://jobs.smartrecruiters.com/BoschGroup/${item.id}`,
        companyUrl: "https://www.bosch.com.vn/",
      });
    }
  }

  return jobs;
}

function plainLines(html: string) {
  const blocks = new Set(["p", "div", "li", "br", "h1", "h2", "h3", "h4", "tr"]);
  let text = "";
  let hidden = false;
  const parser = new Parser({
    onopentag(tag) {
      if (tag === "script" || tag === "style") hidden = true;
      if (blocks.has(tag)) text += "\n";
    },
    ontext(value) { if (!hidden) text += value; },
    onclosetag(tag) {
      if (tag === "script" || tag === "style") hidden = false;
      if (blocks.has(tag)) text += "\n";
    },
  });
  parser.end(html);
  return text.split("\n").map(line => line.trim().replace(/\s+/gu, " ")).filter(Boolean);
}

function shortExcerpt(lines: string[]) {
  const line = lines.find(text => /\p{L}/u.test(text) && !text.endsWith(":")) ?? "";
  const words = line.split(" ");
  const excerpt = words.slice(0, 12).join(" ").slice(0, 200);
  return excerpt.length < line.length ? `${excerpt.trimEnd()}…` : excerpt;
}

export async function readBoschJobDetail(externalId: string, request = fetch): Promise<ExternalJobDetail | null> {
  if (!/^\d+$/.test(externalId)) throw new Error("Mã tin Bosch không hợp lệ.");
  const response = await requestFeed(new URL(`${boschPostings}/${externalId}`), request);
  if (response.status === 404 || response.status === 410) return null;
  if (!response.ok) throw new Error(`Bosch Careers trả HTTP ${response.status}.`);
  const parsed = boschDetail.safeParse(await response.json());
  if (!parsed.success || !parsed.data.active || parsed.data.id !== externalId) return null;

  const { jobDescription, qualifications, additionalInformation } = parsed.data.jobAd.sections;
  const duties = plainLines(jobDescription?.text ?? "");
  const requirements = plainLines(qualifications?.text ?? "");
  const additional = plainLines(additionalInformation?.text ?? "");
  if (!duties.length && !requirements.length && !additional.length) return null;
  const rawQualifiers = requirements.join("\n");
  const qualificationsCriteria = extractRequirements(rawQualifiers, { external: true }).suggestions;
  const scheduleCriteria = extractRequirements(additional.join("\n"), { external: true }).suggestions.filter(
    item => item.kind === "AVAILABILITY" || item.kind === "SESSIONS",
  );
  const criteria = dedupeNormalizedRequirements([...qualificationsCriteria, ...scheduleCriteria]
    .filter(item => item.type !== "UNCLEAR" && item.kind !== "OTHER")
    .map(({ kind, type, value }, index) => ({ id: String(index), kind, type, value })))
    .map(({ kind, type, value }) => ({ kind, type, value }));
  return {
    description: shortExcerpt(duties),
    externalQualifications: shortExcerpt(requirements) || null,
    externalSkills: extractSkillsFromText(rawQualifiers),
    criteria,
  };
}

export async function readJobicyJobs(request = fetch): Promise<ExternalJob[]> {
  const url = new URL("https://jobicy.com/api/v2/remote-jobs?count=100");
  const { jobs } = jobicyFeed.parse(await readFeed(url, request));
  const results = new Map<string, ExternalJob>();
  for (const job of jobs) {
    const type = studentJobType(job.jobType);
    const eligible = /^(anywhere|worldwide|global|viet\s?nam|apac|asia[- ]pacific(?: \(apac\))?)$/i.test(job.jobGeo);
    if (!type || !eligible) continue;
    const externalId = String(job.id);
    results.set(externalId, {
      externalId,
      title: job.jobTitle,
      company: job.companyName,
      type,
      externalLocation: `Từ xa · ${job.jobGeo}`,
      postedAt: job.pubDate,
      sourceUrl: job.url,
    });
  }
  return [...results.values()];
}
