import { resolve } from "node:path";

export function cvDirectory() {
  return resolve(process.env.CV_DIR || "data/cv");
}
