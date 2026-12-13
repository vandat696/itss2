import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { FormError, long, short, validate } from "@/shared/FormValidation";
import { normalize } from "@/shared/matching/JobMatchingRules";
import { profileId, slotsSchema, skillsSchema } from "./ProfileData";
import { cvDirectory } from "./CvStorage";
import { validatedCvBytes } from "./CvValidation";

export const profileSchema = z.object({
  major: short, year: short, skills: z.array(short.min(1)).max(60),
  experience: long, projects: long, months: z.number().int().min(0).max(600).nullable(),
  availability: slotsSchema,
  weeklySessions: z.number().int().min(0).max(7).nullable().default(null),
});

export function normalizeSkills(values: string[]) {
  return [...new Map(values.map((skill) => [normalize(skill), skill.trim()])).entries()]
    .filter(([key]) => key).map(([, skill]) => skill);
}

export const parseSkills = (value: string) => normalizeSkills(value.split(","));

export async function readBaseline() {
  const record = await db.progressRecord.findFirst({ where: { profileId, kind: "BASELINE" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  if (!record) return null;
  return {
    createdAt: record.createdAt, detail: record.detail,
    skills: skillsSchema.parse(record.skills ?? []),
    profile: profileSchema.safeParse(record.profileSnapshot).data ?? null,
  };
}

export async function writeProfile(input: unknown, mode: "upsert" | "create" | "update", file?: File) {
  const data = validate(profileSchema, input);
  data.skills = normalizeSkills(data.skills);
  if (!Object.values(data).some((value) => Array.isArray(value) ? value.length > 0 : value !== "" && value !== null) && !file) {
    throw new FormError("Hãy nhập ít nhất một thông tin hoặc đính kèm CV.");
  }

  let uploaded: { path: string; key: string; original: string } | undefined;
  try {
    if (file) {
      const bytes = await validatedCvBytes(file);
      const folder = cvDirectory();
      const key = `${randomUUID()}.pdf`;
      await mkdir(folder, { recursive: true });
      const path = join(folder, key);
      await writeFile(path, bytes, { flag: "wx" });
      uploaded = { key, path, original: file.name.slice(0, 200) };
    }
    return await db.$transaction(async (tx) => {
      // Mutating the profile first serializes baseline and first-CV decisions for this profile.
      const where = { id: profileId };
      const create = { id: profileId, ...data };
      const profile = mode === "create" ? await tx.studentProfile.create({ data: create })
        : mode === "update" ? await tx.studentProfile.update({ where, data })
        : await tx.studentProfile.upsert({ where, create, update: data });
      const baseline = await tx.progressRecord.findFirst({ where: { profileId, kind: "BASELINE" }, select: { id: true } });
      const firstCv = uploaded && !(await tx.cvSnapshot.count({ where: { profileId } }));
      if (uploaded) await tx.cvSnapshot.create({ data: { profileId, original: uploaded.original, fileKey: uploaded.key, skills: data.skills } });
      await tx.progressRecord.create({ data: {
        profileId, kind: baseline ? "PROFILE" : "BASELINE",
        title: !baseline ? "Tạo hồ sơ đầu tiên" : firstCv ? "Lưu CV đầu tiên" : "Cập nhật hồ sơ năng lực",
        detail: uploaded ? `CV: ${uploaded.original}` : [data.major, data.year].filter(Boolean).join(" · ") || "Hồ sơ nhập thủ công",
        skills: data.skills, ...(!baseline ? { profileSnapshot: data } : {}),
      } });
      return profile;
    });
  } catch (error) {
    if (uploaded) await unlink(uploaded.path).catch(() => {});
    throw error;
  }
}
