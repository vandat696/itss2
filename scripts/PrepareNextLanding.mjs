import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const landing = resolve(root, "frontend", "landing");
const target = resolve(root, "public", "landing");
await mkdir(target, { recursive: true });
for (const name of ["LandingStyles.css", "LandingInteractions.js", "assets"]) {
  await cp(resolve(landing, name), resolve(target, name), { recursive: true });
}
// Absolute asset URLs let Next serve the landing at /gioi-thieu and /landing/index.html.
const html = (await readFile(resolve(landing, "index.html"), "utf8"))
  .replace(/(src|href)="(assets\/[^\"]+|LandingStyles\.css|LandingInteractions\.js)"/g, '$1="/landing/$2"');
await writeFile(resolve(target, "index.html"), html);
console.log("Prepared Michii landing in public/landing/");
