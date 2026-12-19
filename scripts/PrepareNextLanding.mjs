import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { writeLandingLocales } from "./WriteLandingLocales.mjs";

const root = resolve(import.meta.dirname, "..");
const landing = resolve(root, "frontend", "landing");
const target = resolve(root, "public", "landing");
await mkdir(target, { recursive: true });
for (const name of ["LandingStyles.css", "LanguagePicker.css", "LandingInteractions.js", "assets"]) {
  await cp(resolve(landing, name), resolve(target, name), { recursive: true });
}
// Absolute asset URLs let Next serve the landing at /gioi-thieu and /landing/index.html.
const html = (await readFile(resolve(landing, "index.html"), "utf8"))
  .replace(/(src|href)="(assets\/[^\"]+|(?:LandingStyles|LanguagePicker)\.css|Landing(?:Interactions|Translations)\.js)"/g, '$1="/landing/$2"');
await writeFile(resolve(target, "index.html"), html);
await writeLandingLocales(root, target);
console.log("Prepared Michii landing in public/landing/");
