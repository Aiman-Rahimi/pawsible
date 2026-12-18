import { defineConfig } from "vitest/config";
import path from "node:path";

// Integration tests run against a real PostgreSQL database, never the development one.
const TEST_DB = process.env.TEST_DATABASE_URL ?? "postgresql://pawsible:pawsible@127.0.0.1:5544/pawsible_test";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    env: { DATABASE_URL: TEST_DB, NEXTAUTH_SECRET: "test-secret" },
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
