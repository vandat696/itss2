"use server";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { redirect } from "next/navigation";
import { db } from "@/backend/database/PrismaClient";
import { ActionState, FormError, formFailure, input, validate } from "@/shared/FormValidation";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import { profileId } from "./ProfileData";
import { detectCvFileType, maxCvSizeBytes } from "@/shared/profile/CvUploadRules";
import { parseOptionalNonNegativeInt, profileFormSchema } from "@/shared/profile/ProfileValidation";
import { resolveImmutableBaseline } from "@/shared/profile/BaselineProfileRules";
import { cvDirectory } from "./CvStorage";

function readSlots(form: FormData, dayField: string, startField: string, endField: string) {
  const daysList = form.getAll(dayField);
  const starts = form.getAll(startField);
  const ends = form.getAll(endField);
  return daysList.map((day, index) => ({
    day: Number(day),
    start: typeof starts[index] === "string" ? starts[index] : "",
    end: typeof ends[index] === "string" ? ends[index] : "",
  }));
}

export async function saveProfile(job: string, _: ActionState, form: FormData): Promise<ActionState> {
  let uploaded: { path: string; key: string; original: string } | undefined;
  try {
    const normalizedSkills = dedupeCanonicalSkills(input(form, "skills").split(","));
    const data = validate(profileFormSchema, {
      major: input(form, "major"),
      year: input(form, "year"),
      skills: normalizedSkills,
      experience: input(form, "experience"),
      projects: input(form, "projects"),
      months: parseOptionalNonNegativeInt(input(form, "months")),
      sessionsPerWeek: parseOptionalNonNegativeInt(input(form, "sessionsPerWeek")),
      availability: readSlots(form, "day", "start", "end"),
      classSchedule: readSlots(form, "classDay", "classStart", "classEnd"),
    });

    const file = form.get("cv");
    if (file instanceof File && (file.name || file.size)) {
      const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      const fileType = detectCvFileType(file.name, file.type, header);
      if (!file.size || file.size > maxCvSizeBytes || !fileType) {
        throw new FormError(
          "CV cần là tệp PDF hoặc DOCX hợp lệ, tối đa 5 MB. Bạn có thể bỏ tệp và lưu hồ sơ thủ công.",
        );
      }
      const folder = cvDirectory();
      const key = `${randomUUID()}.${fileType}`;
      await mkdir(folder, { recursive: true });
      uploaded = { key, path: join(folder, key), original: file.name.slice(0, 200) };
      await writeFile(uploaded.path, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
    }

    await db.$transaction(async (tx) => {
      const [previous, existingBaseline] = await Promise.all([
        tx.studentProfile.findUnique({ where: { id: profileId } }),
        tx.baselineProfile.findUnique({ where: { profileId } }),
      ]);
      const firstCv = uploaded && !(await tx.cvSnapshot.count({ where: { profileId } }));
      await tx.studentProfile.upsert({ where: { id: profileId }, create: { id: profileId, ...data }, update: data });
      if (uploaded) {
        await tx.cvSnapshot.create({
          data: { profileId, original: uploaded.original, fileKey: uploaded.key, skills: data.skills },
        });
      }

      const baselineResolution = resolveImmutableBaseline(
        existingBaseline
          ? {
              ...existingBaseline,
              skills: Array.isArray(existingBaseline.skills) ? (existingBaseline.skills as string[]) : [],
            }
          : null,
        profileId,
        data,
        Boolean(uploaded),
      );
      if (baselineResolution.action === "CREATE") {
        await tx.baselineProfile.create({ data: baselineResolution.data });
      }

      await tx.progressRecord.create({
        data: {
          profileId,
          kind: existingBaseline ? "PROFILE" : "BASELINE",
          title: !existingBaseline
            ? uploaded
              ? "Tạo hồ sơ đầu tiên (kèm CV)"
              : "Tạo hồ sơ đầu tiên"
            : firstCv
              ? "Lưu CV đầu tiên"
              : previous
                ? "Cập nhật hồ sơ năng lực"
                : "Tạo hồ sơ đầu tiên",
          detail: uploaded
            ? `CV: ${uploaded.original}`
            : [data.major, data.year].filter(Boolean).join(" · ") || "Hồ sơ nhập thủ công",
          skills: data.skills,
        },
      });
    });
  } catch (error) {
    if (uploaded) await unlink(uploaded.path).catch(() => {});
    return formFailure(error);
  }
  redirect(job ? `/jobs/${encodeURIComponent(job)}/match` : "/journey");
}
