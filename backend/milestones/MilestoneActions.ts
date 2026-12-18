"use server";

import { readLevel } from "@/shared/milestones/Level";
import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { type ActionState, formFailure, input } from "@/shared/FormValidation";
import { parseSkills } from "@/backend/profile/ProfileService";
import { removeMilestone, writeMilestone } from "./MilestoneService";

export async function saveMilestone(id: string, draft: { journeyId?: string; assessmentId?: string }, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/journey");
  let journeyId: string | null = null;
  let level = false;
  try {
    const intent = input(form, "intent");
    const milestone = intent === "delete" && id
      ? await removeMilestone(user.id, id)
      : await writeMilestone(user.id, id, {
        checked: form.has("checklist") ? form.getAll("step").map(Number) : undefined,
        title: input(form, "title"),
        description: input(form, "description"),
        career: input(form, "career"),
        successCriteria: input(form, "successCriteria"),
        type: input(form, "type"),
        jobId: input(form, "job") || null,
        dueDate: input(form, "dueDate") || null,
        complete: intent === "complete",
        result: {
          learned: input(form, "learned"),
          skills: parseSkills(input(form, "learnedSkills")),
          experience: input(form, "learnedExperience"),
          projects: input(form, "learnedProjects"),
        },
      }, draft);
    journeyId = milestone.journeyId;
    level = Boolean(readLevel(milestone.learningDraft));
  } catch (error) {
    return formFailure(error);
  }
  if (level) redirect("/journeys#levels");
  redirect(journeyId ? `/journeys/${journeyId}` : "/journey");
}
