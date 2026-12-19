"use server";

import { cookies } from "next/headers";
import { isLocale, localeCookie } from "@/shared/i18n/Locale";

export async function setLocale(value: unknown) {
  if (!isLocale(value)) return;
  (await cookies()).set(localeCookie, value, { maxAge: 31_536_000, sameSite: "lax", path: "/" });
}
