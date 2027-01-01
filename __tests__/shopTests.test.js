import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { BUGS } from "@/lib/bugHunt";
import { ESCAPED } from "@/lib/escapedBugs";
import { ESCAPED_TESTS } from "@/lib/escapedTests";
import { SHOP_TESTS } from "@/lib/shopTests";

const lines = (code) => code.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join("\n");

// Visitors are told these tests catch the bugs, so they must be the code that
// the e2e specs run against the page.
describe.each([
  ["SHOP_TESTS", SHOP_TESTS, BUGS, "e2e/shop-bugs.spec.js"],
  ["ESCAPED_TESTS", ESCAPED_TESTS, ESCAPED, "e2e/escaped-bugs.spec.js"],
])("%s", (_, tests, bugs, file) => {
  const spec = lines(readFileSync(file, "utf8"));

  it("has one test for each bug", () => {
    expect(Object.keys(tests).sort()).toEqual(bugs.map((bug) => bug.id).sort());
  });

  it.each(bugs.map((bug) => bug.id))("%s is the code that runs in e2e", (id) => {
    const start = spec.indexOf(`async ${id}({`);
    const body = spec.slice(start, spec.indexOf("\n},", start));
    expect(start).toBeGreaterThan(-1);
    expect(body.split("\n").slice(1).join("\n")).toBe(lines(tests[id]));
  });
});
