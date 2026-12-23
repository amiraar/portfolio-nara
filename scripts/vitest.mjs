/**
 * scripts/vitest.mjs — Run Vitest from the canonical-case project path.
 *
 * Usage:  node scripts/vitest.mjs [vitest args]   (npm test / npm run test:watch)
 *
 * On Windows, Vitest fails every test file ("Vitest failed to find the current
 * suite / runner") when the process starts with a working directory whose drive
 * letter is lower case (c:\…, as some editors and terminals open it) instead of
 * C:\…. Reproduced with Vitest 4.1.12 and 5.1.x; setting `root` or calling
 * process.chdir() inside vitest.config.mjs is too late to help. Changing to the
 * canonical path before Vitest starts fixes it. On other platforms this is a no-op.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

process.chdir(fs.realpathSync.native(process.cwd()));

// npm runs scripts from the package root, so resolve Vitest's CLI from there:
// a path built from this file's URL would keep the lower-case drive letter.
const vitestCli = path.join(process.cwd(), "node_modules", "vitest", "vitest.mjs");

const result = spawnSync(process.execPath, [vitestCli, ...process.argv.slice(2)], { stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
