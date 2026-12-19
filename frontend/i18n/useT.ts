import { useLocale } from "next-intl";
import { createTranslator } from "@/shared/i18n/Translate";

export function useT() {
  return createTranslator(useLocale());
}
