import { it, expect } from "vitest";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults.js";
import { splitProjects } from "../lib/featuredProjects.js";
import { KINDS, isKind, tileSpans } from "../lib/projectKinds.js";

const { others } = splitProjects(PORTFOLIO_DEFAULTS.projects);

it("counts the default projects per filter", () =>
  expect(KINDS.map((k) => others.filter((p) => isKind(p, k)).length)).toEqual([12, 7, 3, 2, 4]));

it("survives missing fields", () =>
  expect(KINDS.map((k) => isKind({ name: "x", type: null }, k))).toEqual([true, false, false, false, false]));

it("fills the last row", () => {
  const spans = tileSpans(others);
  expect(spans.reduce((a, b) => a + b) % 4).toBe(0);
  expect(spans.slice(-2)).toEqual([2, 2]);
  expect(tileSpans([])).toEqual([]);
});
