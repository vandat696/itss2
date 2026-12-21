import en from "./messages/en.json";
import ja from "./messages/ja.json";
import { appLocale, type Locale } from "./Locale";

type Catalog = Record<string, string>;
const dictionaries: Record<Exclude<Locale, "vi">, Catalog> = { en, ja };
const placeholder = /\{(\d+)\}/g;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function compilePatterns(catalog: Catalog) {
  return Object.entries(catalog).flatMap(([source, target]) => {
    const tokens = [...source.matchAll(placeholder)];
    if (!tokens.length) return [];
    const parts = source.split(/\{\d+\}/);
    const pattern = new RegExp(`^${parts.map(escapeRegex).join("([\\s\\S]*?)")}$`, "u");
    return [{ pattern, target, order: tokens.map(token => token[1]), literalLength: parts.join("").length }];
  }).sort((a, b) => b.literalLength - a.literalLength);
}

const patterns = { en: compilePatterns(en), ja: compilePatterns(ja) };

export function createTranslator(locale: string) {
  const language = appLocale(locale);
  const catalog = language === "vi" ? null : dictionaries[language];
  const activePatterns = language === "vi" ? null : patterns[language];

  function translateText(value: string, depth: number): string {
    if (!catalog || !activePatterns) return value;
    const key = value.trim().replace(/\s+/gu, " ");
    if (!key) return value;
    let translation = Object.hasOwn(catalog, key) ? catalog[key] : undefined;
    if (translation === undefined) {
      for (const entry of activePatterns) {
        const match = entry.pattern.exec(key);
        if (!match) continue;
        translation = entry.target.replace(placeholder, (_: string, index: string) => {
          const captured = match[entry.order.indexOf(index) + 1] ?? "";
          if (!captured || depth >= 2 || captured === key) return captured;
          return translateText(captured, depth + 1);
        });
        break;
      }
    }
    if (translation === undefined) return value;
    return `${value.match(/^\s*/u)?.[0]}${translation}${value.match(/\s*$/u)?.[0]}`;
  }

  function t<T>(value: T): T;
  function t(value: unknown) {
    if (!catalog || typeof value !== "string") return value;
    return translateText(value, 0);
  }

  return Object.assign(t, { locale: language });
}
