import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: {
    // Convex tests run in edge-runtime; UI tests opt into jsdom with a `@vitest-environment jsdom` docblock.
    environment: "edge-runtime",
    passWithNoTests: true,
  },
});
