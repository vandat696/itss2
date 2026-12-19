"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { formFailure, input, required, validate, type ActionState } from "@/shared/FormValidation";

export async function createJourney(suggestion: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/journeys");
  let id: string;
  try {
    const title = validate(required("Hãy nhập tên hành trình."), input(form, "title"));
    ({ id } = await db.careerJourney.create({ data: { title, userId: user.id }, select: { id: true } }));
  } catch (error) {
    return formFailure(error);
  }
  revalidatePath("/journeys");
  redirect(`/journeys/${id}${suggestion ? `?${suggestion}` : ""}`);
}
