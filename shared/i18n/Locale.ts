export const localeCookie = "michii_locale";
export const locales = ["vi", "en", "ja"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: unknown): value is Locale {
  return locales.some(locale => locale === value);
}

export function appLocale(value: unknown): Locale {
  return isLocale(value) ? value : "vi";
}
