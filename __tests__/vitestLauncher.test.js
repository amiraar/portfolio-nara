import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = path.resolve(__dirname, "..");

// The bug only exists on Windows: a lower-case drive letter in the starting
// working directory (c:\… instead of C:\…) made every test file fail.
describe.runIf(process.platform === "win32")("scripts/vitest.mjs", () => {
  it("runs tests when started from a lower-case drive path", () => {
    const lowerCaseRoot = root[0].toLowerCase() + root.slice(1);
    const result = spawnSync(
      process.execPath,
      ["scripts/vitest.mjs", "run", "--config", "__tests__/fixtures/launcher/vitest.config.mjs"],
      { cwd: lowerCaseRoot, encoding: "utf8" }
    );
    const output = `${result.stdout}${result.stderr}`;
    expect(output).not.toMatch(/failed to find the (current suite|runner)/);
    expect(output).toMatch(/1 passed/);
    expect(result.status).toBe(0);
  }, 60_000);
});
