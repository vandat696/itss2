import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

export async function writeLandingLocales(root, output) {
  const messages = Object.fromEntries(await Promise.all(["en", "ja"].map(async (locale) => [
    locale,
    JSON.parse(await readFile(resolve(root, "shared/i18n/messages", `${locale}.json`), "utf8")),
  ])));
  await writeFile(resolve(output, "LandingTranslations.js"), `globalThis.michiiLandingMessages = ${JSON.stringify(messages)};\n`);
}
