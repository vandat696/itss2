"use server";

import { redirect } from "next/navigation";
import { db } from "@/backend/database/PrismaClient";
import { formFailure, input, required, validate, type ActionState } from "@/shared/FormValidation";

export async function createJourney(suggestion: string, _: ActionState, form: FormData): Promise<ActionState> {
  let id: string;
  try {
    const title = validate(required("Hãy nhập tên hành trình."), input(form, "title"));
    ({ id } = await db.careerJourney.create({ data: { title }, select: { id: true } }));
  } catch (error) {
    return formFailure(error);
  }
  redirect(`/journeys/${id}${suggestion ? `?${suggestion}` : ""}`);
}
