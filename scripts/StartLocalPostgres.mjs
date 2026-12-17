import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";

// Only manage a local cluster explicitly configured for this installation.
const root = process.env.MICHII_LOCAL_POSTGRES;
const database = URL.parse(process.env.DATABASE_URL);
if (root && !process.env.CAREER_TEST_RUN && database?.protocol === "postgresql:" && database.hostname === "127.0.0.1") {
  const pgCtl = join(root, "package", "native", "bin", process.platform === "win32" ? "pg_ctl.exe" : "pg_ctl");
  const args = ["-D", join(root, "cluster")];
  const status = spawnSync(pgCtl, [...args, "status"], { windowsHide: true });
  if (status.error) throw status.error;
  if (status.status === 3) {
    execFileSync(pgCtl, [...args, "-l", join(root, "postgres.log"), "-w", "start"], {
      stdio: "inherit",
      windowsHide: true,
    });
  } else if (status.status !== 0) {
    throw new Error("Không kiểm tra được PostgreSQL. Hãy kiểm tra MICHII_LOCAL_POSTGRES trong .env.");
  }
}
