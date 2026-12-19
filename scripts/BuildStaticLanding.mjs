import { mkdir, cp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { writeLandingLocales } from './WriteLandingLocales.mjs';

const root = resolve(import.meta.dirname, '..');
const landing = resolve(root, 'frontend', 'landing');
const out = resolve(root, 'dist');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const file of ['index.html', 'LandingStyles.css', 'LanguagePicker.css', 'LandingInteractions.js', 'assets']) {
  await cp(resolve(landing, file), resolve(out, file), { recursive: true });
}
await writeLandingLocales(root, out);
console.log('Built static landing page in dist/');
