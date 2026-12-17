import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("../", import.meta.url)) },
  },
  test: {
    experimental: { fsModuleCache: true },
    include: ["tests/unit/**/*.test.{ts,tsx}"],
  },
});
