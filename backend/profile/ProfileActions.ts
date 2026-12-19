"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/backend/auth/Session";
import { type ActionState, formFailure, input } from "@/shared/FormValidation";
import { parseSkills, writeProfile } from "./ProfileService";

export async function saveProfile(job: string, onboarding: boolean, updatingCv: boolean, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/profile");
  try {
    const numberOrBlank = (name: string) => {
      const value = input(form, name).trim();
      return value ? (/^\d+$/.test(value) ? Number(value) : NaN) : null;
    };
    const starts = form.getAll("start");
    const ends = form.getAll("end");
    const classStarts = form.getAll("classStart");
    const classEnds = form.getAll("classEnd");
    const file = form.get("cv");
    const ratedNames = form.getAll("ratedName");
    const levels = form.getAll("skillLevel");
    await writeProfile(
      user.id,
      {
        major: input(form, "major"),
        year: input(form, "year"),
        skills: parseSkills(input(form, "skills")),
        skillRatings: ratedNames.flatMap((name, i) => levels[i] ? [{ name, level: levels[i] }] : []),
        experience: input(form, "experience"),
        projects: input(form, "projects"),
        months: numberOrBlank("months"),
        weeklySessions: numberOrBlank("weeklySessions"),
        availability: form.getAll("day").map((day, index) => ({
          day: Number(day),
          start: starts[index],
          end: ends[index],
        })),
        classSchedule: form.getAll("classDay").map((day, index) => ({
          day: Number(day),
          start: classStarts[index],
          end: classEnds[index],
        })),
      },
      onboarding ? "create" : "upsert",
      file instanceof File && (file.name || file.size) ? file : undefined,
    );
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath("/journeys");
  revalidatePath("/milestones");
  redirect(job ? `/jobs/${encodeURIComponent(job)}/match` : onboarding || updatingCv ? "/" : "/journey");
}
