import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

const projectRoot = join(__dirname, "..");
const baseURL = "http://127.0.0.1:3011";
const runId = process.env.CAREER_TEST_RUN ?? randomUUID();
const databaseUrl = process.env.E2E_DATABASE_URL;
const directUrl = process.env.E2E_DIRECT_URL;

if (!databaseUrl || !directUrl) {
  throw new Error("E2E_DATABASE_URL và E2E_DIRECT_URL phải trỏ tới một database PostgreSQL dành riêng cho test.");
}

process.env.CAREER_TEST_RUN = runId;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL,
    trace: "retain-on-failure",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: "npm run db:setup && npm run start -- --port 3011",
    cwd: projectRoot,
    url: baseURL,
    timeout: 90_000,
    env: {
      DATABASE_URL: databaseUrl,
      DIRECT_URL: directUrl,
      CV_DIR: join(projectRoot, "data", `e2e-${runId}`),
    },
  },
});
