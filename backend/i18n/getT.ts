import "server-only";
import { getLocale } from "next-intl/server";
import { createTranslator } from "@/shared/i18n/Translate";

export async function getT() {
  return createTranslator(await getLocale());
}
