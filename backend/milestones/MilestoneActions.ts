"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { type ActionState, formFailure, input } from "@/shared/FormValidation";
import { parseSkills } from "@/backend/profile/ProfileService";
import { removeMilestone, writeMilestone } from "./MilestoneService";

export async function saveMilestone(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/journey");
  try {
    const intent = input(form, "intent");
    if (intent === "delete" && id) await removeMilestone(user.id, id);
    else {
      await writeMilestone(user.id, id, {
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
      });
    }
  } catch (error) {
    return formFailure(error);
  }
  redirect("/journey");
}
