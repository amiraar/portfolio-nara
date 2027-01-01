import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { BUGS } from "@/lib/bugHunt";
import { SHOP_TESTS } from "@/lib/shopTests";

const lines = (code) => code.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join("\n");

// Visitors are told these tests catch the bugs, so they must be the code that
// e2e/shop-bugs.spec.js runs against the page.
describe("SHOP_TESTS", () => {
  const spec = lines(readFileSync("e2e/shop-bugs.spec.js", "utf8"));

  it("has one test for each bug", () => {
    expect(Object.keys(SHOP_TESTS).sort()).toEqual(BUGS.map((bug) => bug.id).sort());
  });

  it.each(BUGS.map((bug) => bug.id))("%s is the code that runs in e2e", (id) => {
    const start = spec.indexOf(`async ${id}({`);
    const body = spec.slice(start, spec.indexOf("\n},", start));
    expect(start).toBeGreaterThan(-1);
    expect(body.split("\n").slice(1).join("\n")).toBe(lines(SHOP_TESTS[id]));
  });
});
