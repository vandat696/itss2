import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const sourceDirectories = new Set(["backend", "docs", "frontend", "scripts", "shared", "src", "tests", ".github"]);
const sourceFile = /\.(?:[cm]?[jt]sx?|css|html|json|mdx?|prisma|sql|ya?ml)$/i;
const marker = /^(?:<{7,}|>{7,}|\|{7,})(?:\s|$)/;
const conflicts = [];

function scan(directory, root = false) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && (!root || sourceDirectories.has(entry.name))) {
      scan(path);
    } else if (entry.isFile() && sourceFile.test(entry.name)) {
      const first = readFileSync(path, "utf8").split(/\r?\n/).findIndex((line) => marker.test(line));
      if (first >= 0) conflicts.push(`${path}:${first + 1}`);
    }
  }
}

scan(".", true);
if (conflicts.length) {
  console.error("Còn dấu xung đột Git. Hãy hợp nhất nội dung và kiểm tra các tệp sau:");
  for (const conflict of conflicts) console.error(`  ${conflict}`);
  process.exitCode = 1;
}
