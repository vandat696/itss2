import { randomUUID } from "node:crypto";
import { calendarToday } from "@/shared/milestones/MilestoneRules";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { db } from "@/backend/database/PrismaClient";
import { FormError, short, validate } from "@/shared/FormValidation";
import { profileEntries } from "@/shared/profile/ProfileEntries";
import { ratedSkills, ratingsSchema, readSkills } from "@/shared/profile/SkillRatings";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import { resolveImmutableBaseline } from "@/shared/profile/BaselineProfileRules";
import { slotsSchema, skillsSchema } from "./ProfileData";
import { cvDirectory } from "./CvStorage";
import { validatedCvFile } from "./CvValidation";

export const profileSchema = z.object({
  major: short,
  year: short,
  skills: z.array(short.min(1)).max(60),
  skillRatings: ratingsSchema.optional(),
  experience: profileEntries,
  projects: profileEntries,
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
      ...readSkills(row.skills),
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
  const { skillRatings, ...data } = validate(profileSchema, input);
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
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const where = { userId };
      const previous = skillRatings === undefined
        ? await tx.studentProfile.findUnique({ where, select: { skills: true } })
        : null;
      const levels = skillRatings ?? readSkills(previous?.skills ?? []).skillRatings;
      const skills = ratedSkills(data.skills, levels);
      const update = { ...data, skills };
      const create = { userId, ...update };
      const profile =
        mode === "create"
          ? await tx.studentProfile.create({ data: create })
          : mode === "update"
            ? await tx.studentProfile.update({ where, data: update })
            : await tx.studentProfile.upsert({ where, create, update });

      const existingBaseline = await tx.baselineProfile.findUnique({
        where: { profileId: profile.id }, select: { id: true },
      });
      const hasBaseline = existingBaseline || await tx.progressRecord.findFirst({
        where: { userId, kind: "BASELINE" },
        select: { id: true },
      });
      if (!hasBaseline) {
        const baselineResolution = resolveImmutableBaseline(null, profile.id, data, Boolean(uploaded));
        if (baselineResolution.action === "CREATE") {
          await tx.baselineProfile.create({
            data: { ...baselineResolution.data, skills: ratedSkills(baselineResolution.data.skills, levels) },
          });
        }
      }

      const firstCv = uploaded && !(await tx.cvSnapshot.count({ where: { profileId: profile.id } }));
      if (uploaded) {
        const snapshot = await tx.cvSnapshot.create({
          data: { profileId: profile.id, original: uploaded.original, fileKey: uploaded.key, skills: data.skills },
        });
        if (firstCv) {
          await tx.milestone.create({
            data: {
              userId, type: "CV", status: "COMPLETED", title: "CV đầu tiên",
              description: uploaded.original, learned: "", successCriteria: "Lưu CV đầu tiên",
              completedAt: snapshot.createdAt, dueDate: calendarToday(snapshot.createdAt),
            },
          });
        }
      }

      await tx.progressRecord.create({
        data: {
          userId,
          profileId: profile.id,
          kind: hasBaseline ? "PROFILE" : "BASELINE",
          title: !hasBaseline
            ? "Tạo hồ sơ đầu tiên"
            : firstCv
              ? "Lưu CV đầu tiên"
              : "Cập nhật hồ sơ năng lực",
          detail: uploaded
            ? `CV: ${uploaded.original}`
            : [data.major, data.year].filter(Boolean).join(" · ") || "Hồ sơ nhập thủ công",
          skills: data.skills,
          ...(!hasBaseline ? { profileSnapshot: { ...data, skillRatings: readSkills(skills).skillRatings } } : {}),
        },
      });
      return { ...profile, ...readSkills(profile.skills) };
    });
  } catch (error) {
    if (uploaded) await unlink(uploaded.path).catch(() => {});
    throw error;
  }
}
