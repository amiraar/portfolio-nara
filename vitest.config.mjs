import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.js"],
    globals: true,
    // e2e/ holds Playwright specs, run with `npm run test:e2e`.
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
  resolve: {
    alias: {
      // ESM has no __dirname; this resolves to the project root (this file's folder).
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});
