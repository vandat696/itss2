"use server";

import { readLevel } from "@/shared/milestones/Level";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/backend/auth/Session";
import { type ActionState, formFailure, input } from "@/shared/FormValidation";
import { parseSkills } from "@/backend/profile/ProfileService";
import { removeMilestone, writeMilestone } from "./MilestoneService";

export async function saveMilestone(id: string, draft: { journeyId?: string; assessmentId?: string }, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/journey");
  let journeyId: string | null = null;
  let learningAnchor: string | undefined;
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
    if (readLevel(milestone.learningDraft)) {
      learningAnchor = intent === "delete" ? "levels"
        : "status" in milestone && milestone.status === "COMPLETED" ? "experience-latest" : "learning-latest";
    }
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath("/journeys");
  revalidatePath("/milestones");
  if (learningAnchor) redirect(`/journeys#${learningAnchor}`);
  redirect(journeyId ? `/journeys/${journeyId}` : "/milestones");
}

export async function startSkillPlan(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/journeys/skills");
  let milestoneId: string;
  try {
    const skill = input(form, "skill");
    const milestone = await writeMilestone(user.id, "", {
      title: skill,
      targetSkill: skill,
      type: "SKILL",
      dueDate: input(form, "dueDate") || null,
    });
    milestoneId = milestone.id;
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath("/journey");
  revalidatePath("/journeys");
  redirect(`/milestones/${milestoneId}`);
}
