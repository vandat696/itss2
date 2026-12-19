import { readSkills } from "@/shared/profile/SkillRatings";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "@/backend/database/PrismaClient";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { cvDirectory } from "@/backend/profile/CvStorage";

const MAX_CV_TEXT_CHARS = 6000;

export type StudentAiContext = {
  hasProfile: boolean;
  major: string;
  year: string;
  skills: string[];
  months: number | null;
  experience: string;
  projects: string;
  latestCvFileName: string | null;
  latestCvText: string;
  contextText: string;
};

async function extractTextFromStoredCv(fileKey: string, fileData?: Uint8Array | null): Promise<string> {
  let buffer: Buffer;
  if (fileData && fileData.byteLength > 0) {
    buffer = Buffer.from(fileData);
  } else {
    const directory = cvDirectory();
    const fullPath = resolve(directory, fileKey);
    if (!fullPath.startsWith(directory + sep)) return "";

    try {
      buffer = await readFile(fullPath);
    } catch {
      return "";
    }
  }

  try {
    if (fileKey.toLowerCase().endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      return (result.value ?? "").replace(/\u0000/g, "").trim().slice(0, MAX_CV_TEXT_CHARS);
    }
    const pdf = await getDocumentProxy(new Uint8Array(buffer), {
      disableFontFace: true,
      useSystemFonts: false,
    });
    try {
      const { text } = await extractText(pdf, { mergePages: true });
      const raw = Array.isArray(text) ? text.join("\n") : String(text ?? "");
      return raw.replace(/\u0000/g, "").trim().slice(0, MAX_CV_TEXT_CHARS);
    } finally {
      await pdf.loadingTask.destroy();
    }
  } catch {
    return "";
  }
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

export async function buildStudentAiContext(userId: string): Promise<StudentAiContext> {
  const [profile, assessments, milestones, growthRecords] = await Promise.all([
    db.studentProfile.findUnique({
      where: { userId },
      include: {
        snapshots: {
          take: 1,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: { original: true, fileKey: true, fileData: true, createdAt: true },
        },
      },
    }),
    db.matchAssessment.findMany({
      where: { userId },
      take: 5,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        percent: true,
        createdAt: true,
        job: { select: { id: true, title: true, company: true, major: true, type: true } },
      },
    }),
    db.milestone.findMany({
      where: { userId },
      take: 10,
      orderBy: [{ updatedAt: "desc" }],
      select: { title: true, type: true, status: true, targetSkill: true, dueDate: true },
    }),
    db.growthRecord.findMany({
      where: { userId },
      take: 6,
      orderBy: [{ achievedOn: "desc" }, { createdAt: "desc" }],
      select: { title: true, knowledge: true, skillsGained: true, achievedOn: true },
    }),
  ]);

  const latestSnapshot = profile?.snapshots[0] ?? null;
  const latestCvText = latestSnapshot ? await extractTextFromStoredCv(latestSnapshot.fileKey, latestSnapshot.fileData) : "";

  const skills = profile ? readSkills(profile.skills).skills : [];
  const major = profile?.major ?? "";
  const year = profile?.year ?? "";
  const months = profile?.months ?? null;
  const experience = profile?.experience ?? "";
  const projects = profile?.projects ?? "";

  const lines: string[] = [];
  if (profile) {
    lines.push("Profile:");
    lines.push(`- Major: ${major || "(not specified)"}`);
    lines.push(`- Year/Cohort: ${year || "(not specified)"}`);
    lines.push(`- Skills: ${skills.length ? skills.join(", ") : "(none listed)"}`);
    lines.push(`- Experience months: ${months !== null ? `${months} months` : "(not specified)"}`);
    if (experience.trim()) lines.push(`- Experience: ${experience.trim().slice(0, 1200)}`);
    if (projects.trim()) lines.push(`- Projects: ${projects.trim().slice(0, 1200)}`);
    if (profile.weeklySessions !== null) lines.push(`- Weekly available sessions: ${profile.weeklySessions}`);
  } else {
    lines.push("Profile: Student has not saved a profile yet.");
  }

  if (latestSnapshot) {
    lines.push(`\nLatest uploaded CV file: ${latestSnapshot.original}`);
    if (latestCvText) {
      lines.push(`Extracted CV text:\n${latestCvText}`);
    } else {
      lines.push("(No readable text could be extracted from the stored CV file.)");
    }
  }

  if (assessments.length) {
    lines.push("\nRecent JD match assessments:");
    for (const item of assessments) {
      lines.push(
        `- ${item.job.title} @ ${item.job.company} (${item.job.type}): ${item.percent !== null ? `${item.percent}%` : "undetermined"}`,
      );
    }
  }

  if (milestones.length) {
    lines.push("\nLearning milestones:");
    for (const m of milestones) {
      const skillNote = m.targetSkill ? ` [${m.targetSkill}]` : "";
      const dueNote = m.dueDate ? ` (due ${m.dueDate})` : "";
      lines.push(`- [${m.status}] ${m.type}: ${m.title}${skillNote}${dueNote}`);
    }
  }

  if (growthRecords.length) {
    lines.push("\nRecent growth records:");
    for (const g of growthRecords) {
      const gained = asStringArray(g.skillsGained);
      const skillNote = gained.length ? ` | skills: ${gained.join(", ")}` : "";
      lines.push(`- (${g.achievedOn}) ${g.title}${skillNote}: ${g.knowledge.slice(0, 200)}`);
    }
  }

  return {
    hasProfile: Boolean(profile),
    major,
    year,
    skills,
    months,
    experience,
    projects,
    latestCvFileName: latestSnapshot?.original ?? null,
    latestCvText,
    contextText: lines.join("\n"),
  };
}

export async function buildJobAiContext(userId: string, jobId: string) {
  const job = await db.jobPosting.findFirst({
    where: { id: jobId, ...visibleJobsWhere(userId) },
    include: { requirements: { orderBy: { order: "asc" } } },
  });
  if (!job) return null;

  const lines: string[] = [
    `Title: ${job.title}`,
    `Company: ${job.company}`,
    `Major: ${job.major || "(unspecified)"}`,
    `Type: ${job.type}`,
    `Schedule: ${job.schedule || "(unspecified)"}`,
  ];
  if (job.sessionsPerWeek !== null) lines.push(`Sessions/week: ${job.sessionsPerWeek}`);
  if (job.experience) lines.push(`Experience: ${job.experience}`);
  if (job.externalSkills.length) lines.push(`Listed skills: ${job.externalSkills.join(", ")}`);
  if (job.requirements.length) {
    lines.push("Requirements:");
    for (const req of job.requirements) {
      lines.push(`- [${req.type} / ${req.kind}] ${req.value}`);
    }
  }
  const bodyText = (job.jdText || job.description || "").trim();
  if (bodyText) {
    lines.push(`Job description:\n${bodyText.slice(0, 3500)}`);
  }

  return {
    job,
    jobText: lines.join("\n"),
  };
}
