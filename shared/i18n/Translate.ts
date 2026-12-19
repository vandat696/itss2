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

  function t<T>(value: T): T;
  function t(value: unknown) {
    if (language === "vi" || typeof value !== "string") return value;
    const key = value.trim().replace(/\s+/gu, " ");
    const catalog = dictionaries[language];
    const exact = Object.hasOwn(catalog, key) ? catalog[key] : undefined;
    let translation = exact;
    if (translation === undefined) {
      for (const entry of patterns[language]) {
        const match = entry.pattern.exec(key);
        if (!match) continue;
        translation = entry.target.replace(placeholder, (_, index: string) => match[entry.order.indexOf(index) + 1] ?? "");
        break;
      }
    }
    if (translation === undefined) return value;
    return `${value.match(/^\s*/u)?.[0]}${translation}${value.match(/\s*$/u)?.[0]}`;
  }

  return Object.assign(t, { locale: language });
}
