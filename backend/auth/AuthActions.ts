"use server";

import { redirect } from "next/navigation";
import { db } from "@/backend/database/PrismaClient";
import { type ActionState, formFailure, input } from "@/shared/FormValidation";
import { sanitizeNextPath } from "@/shared/auth/AuthRules";
import { loginDemoUser, loginUser, registerUser } from "./AuthService";
import { deleteCurrentSession } from "./Session";

export async function registerAction(_: ActionState, form: FormData): Promise<ActionState> {
  const nextPath = sanitizeNextPath(input(form, "next"), "/profile");
  try {
    await registerUser(
      {
        name: input(form, "name"),
        email: input(form, "email"),
        password: input(form, "password"),
        confirmPassword: input(form, "confirmPassword"),
      },
      { requireConfirm: true },
    );
  } catch (error) {
    return formFailure(error);
  }
  redirect(nextPath);
}

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  const rawNext = input(form, "next");
  let destination = sanitizeNextPath(rawNext, "");
  try {
    const user = await loginUser({
      email: input(form, "email"),
      password: input(form, "password"),
    });
    if (!destination) {
      const profile = await db.studentProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      destination = profile ? "/journey" : "/profile";
    }
  } catch (error) {
    return formFailure(error);
  }
  redirect(destination);
}

export async function loginDemoAction(_: ActionState, form: FormData): Promise<ActionState> {
  const destination = sanitizeNextPath(input(form, "next"), "/jobs");
  try {
    await loginDemoUser();
  } catch (error) {
    return formFailure(error);
  }
  redirect(destination);
}

export async function logoutAction() {
  await deleteCurrentSession();
  redirect("/login");
}
