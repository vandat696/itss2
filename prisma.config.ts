import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "prisma/config";

if (existsSync(".env")) loadEnvFile(".env");

export default defineConfig({
  schema: "backend/prisma/schema.prisma",
  migrations: { path: "backend/prisma/migrations" },
});
