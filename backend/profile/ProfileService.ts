import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { FormError, long, short, validate } from "@/shared/FormValidation";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import { resolveImmutableBaseline } from "@/shared/profile/BaselineProfileRules";
import { slotsSchema, skillsSchema } from "./ProfileData";
import { cvDirectory } from "./CvStorage";
import { validatedCvFile } from "./CvValidation";

export const profileSchema = z.object({
  major: short,
  year: short,
  skills: z.array(short.min(1)).max(60),
  experience: long,
  projects: long,
  months: z.number().int().min(0).max(600).nullable(),
  availability: slotsSchema.default([]),
  classSchedule: slotsSchema.default([]),
  weeklySessions: z.number().int().min(0).max(7).nullable().default(null),
});

export function normalizeSkills(values: string[]) {
  return dedupeCanonicalSkills(values);
}

export const parseSkills = (value: string) => normalizeSkills(value.split(","));

export async function readBaseline(userId: string) {
  const profileRow = await db.studentProfile.findUnique({
    where: { userId },
    select: { id: true, baseline: true },
  });
  const row = profileRow?.baseline;
  if (row) {
    const profile = {
      major: row.major,
      year: row.year,
      skills: skillsSchema.parse(row.skills),
      experience: row.experience,
      months: row.months,
      projects: row.projects,
      availability: slotsSchema.parse(row.availability),
      classSchedule: slotsSchema.parse(row.classSchedule),
      weeklySessions: row.weeklySessions,
    };
    return {
      createdAt: row.createdAt,
      detail: row.hasCv
        ? "Mốc xuất phát (có CV đính kèm)"
        : [row.major, row.year].filter(Boolean).join(" · ") || "Mốc xuất phát ban đầu",
      skills: profile.skills,
      hasCv: row.hasCv,
      profile,
    };
  }
  const legacy = await db.progressRecord.findFirst({
    where: { userId, kind: "BASELINE" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  if (!legacy) return null;
  return {
    createdAt: legacy.createdAt,
    detail: legacy.detail,
    skills: skillsSchema.parse(legacy.skills ?? []),
    hasCv: legacy.detail.startsWith("CV:"),
    profile: profileSchema.safeParse(legacy.profileSnapshot).data ?? null,
  };
}

export async function writeProfile(
  userId: string,
  input: unknown,
  mode: "upsert" | "create" | "update",
  file?: File,
) {
  const data = validate(profileSchema, input);
  data.skills = normalizeSkills(data.skills);
  if (
    !Object.values(data).some((value) => (Array.isArray(value) ? value.length > 0 : value !== "" && value !== null)) &&
    !file
  ) {
    throw new FormError("Hãy nhập ít nhất một thông tin hoặc đính kèm CV.");
  }

  let uploaded: { path: string; key: string; original: string } | undefined;
  try {
    if (file) {
      const { bytes, fileType } = await validatedCvFile(file);
      const folder = cvDirectory();
      const key = `${randomUUID()}.${fileType}`;
      await mkdir(folder, { recursive: true });
      const path = join(folder, key);
      await writeFile(path, bytes, { flag: "wx" });
      uploaded = { key, path, original: file.name.slice(0, 200) };
    }
    return await db.$transaction(async (tx) => {
      const where = { userId };
      const create = { userId, ...data };
      const profile =
        mode === "create"
          ? await tx.studentProfile.create({ data: create })
          : mode === "update"
            ? await tx.studentProfile.update({ where, data })
            : await tx.studentProfile.upsert({ where, create, update: data });

      const existingBaselineRow = await tx.baselineProfile.findUnique({ where: { profileId: profile.id } });
      const existingBaseline = existingBaselineRow
        ? {
            id: existingBaselineRow.id,
            profileId: existingBaselineRow.profileId,
            major: existingBaselineRow.major,
            year: existingBaselineRow.year,
            skills: skillsSchema.parse(existingBaselineRow.skills),
            experience: existingBaselineRow.experience,
            months: existingBaselineRow.months,
            projects: existingBaselineRow.projects,
            availability: slotsSchema.parse(existingBaselineRow.availability),
            classSchedule: slotsSchema.parse(existingBaselineRow.classSchedule),
            weeklySessions: existingBaselineRow.weeklySessions,
            hasCv: existingBaselineRow.hasCv,
            createdAt: existingBaselineRow.createdAt,
          }
        : null;

      const baselineResolution = resolveImmutableBaseline(existingBaseline, profile.id, data, Boolean(uploaded));
      if (baselineResolution.action === "CREATE") {
        await tx.baselineProfile.create({ data: baselineResolution.data });
      }

      const firstCv = uploaded && !(await tx.cvSnapshot.count({ where: { profileId: profile.id } }));
      if (uploaded) {
        await tx.cvSnapshot.create({
          data: { profileId: profile.id, original: uploaded.original, fileKey: uploaded.key, skills: data.skills },
        });
      }

      const existingLegacyBaseline = await tx.progressRecord.findFirst({
        where: { userId, profileId: profile.id, kind: "BASELINE" },
        select: { id: true },
      });
      await tx.progressRecord.create({
        data: {
          userId,
          profileId: profile.id,
          kind: existingLegacyBaseline ? "PROFILE" : "BASELINE",
          title: !existingLegacyBaseline
            ? "Tạo hồ sơ đầu tiên"
            : firstCv
              ? "Lưu CV đầu tiên"
              : "Cập nhật hồ sơ năng lực",
          detail: uploaded
            ? `CV: ${uploaded.original}`
            : [data.major, data.year].filter(Boolean).join(" · ") || "Hồ sơ nhập thủ công",
          skills: data.skills,
          ...(!existingLegacyBaseline ? { profileSnapshot: data } : {}),
        },
      });
      return profile;
    });
  } catch (error) {
    if (uploaded) await unlink(uploaded.path).catch(() => {});
    throw error;
  }
}
