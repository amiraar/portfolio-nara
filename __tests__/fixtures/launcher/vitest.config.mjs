// Used only by __tests__/vitestLauncher.test.js: runs one trivial check file.
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["__tests__/fixtures/launcher/*.check.js"] } });
