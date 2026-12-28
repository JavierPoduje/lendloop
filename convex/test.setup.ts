/// <reference types="vite/client" />
import { vi } from "vitest";

export const modules = import.meta.glob([
  "./**/*.ts",
  "./_generated/*.js",
  "!./**/*.test.ts",
  "!./test.setup.ts",
]);

export function setTestEnv() {
  vi.stubEnv("ADMIN_EMAILS", "admin@example.com");
  vi.stubEnv("N8N_WEBHOOK_URL", "https://n8n.test/webhook/lendloop");
  vi.stubEnv("N8N_TO_CONVEX_SECRET", "test-n2c");
  vi.stubEnv("CONVEX_TO_N8N_SECRET", "test-c2n");
}
