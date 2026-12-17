import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const windows = process.platform === "win32";
const clientDirectory = join("node_modules", ".prisma", "client");
const stamp = join(clientDirectory, ".michii-generation");
const generatedFiles = ["index.js", "index.d.ts", "schema.prisma", "query_engine-windows.dll.node"];
const inputHash = windows
  ? createHash("sha256")
      .update(readFileSync("backend/prisma/schema.prisma"))
      .update(readFileSync("prisma.config.ts"))
      .update(readFileSync(require.resolve("prisma/package.json")))
      .update(readFileSync(require.resolve("@prisma/client/package.json")))
      .digest("hex")
  : null;

if (windows && existsSync(stamp) && readFileSync(stamp, "utf8") === inputHash &&
    generatedFiles.every((file) => existsSync(join(clientDirectory, file)))) {
  console.log("Prisma Client đã khớp với schema hiện tại.");
} else {
  if (windows) rmSync(stamp, { force: true });
  const result = spawnSync(process.execPath, [require.resolve("prisma/build/index.js"), "generate"], {
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) {
    if (windows && /EPERM[^\n]*query_engine-windows\.dll\.node/i.test(result.stderr + result.stdout)) {
      console.error("Prisma chưa ghi được DLL trên Windows. Dừng npm run dev hoặc npm start của dự án bằng Ctrl+C, rồi chạy lại lệnh.");
    }
    process.exitCode = result.status ?? 1;
  } else if (windows && generatedFiles.every((file) => existsSync(join(clientDirectory, file)))) {
    writeFileSync(stamp, inputHash);
  }
}
