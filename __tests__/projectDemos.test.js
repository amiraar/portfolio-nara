import { it, expect } from "vitest";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults.js";
import { backedFacts } from "../lib/backedFacts.js";
import { PROJECT_DEMOS, demoFor } from "../lib/projectDemos.js";

const { projects } = PORTFOLIO_DEFAULTS;

it("every fact is backed by the project's own text", () => {
  for (const [name, { facts }] of Object.entries(PROJECT_DEMOS)) {
    expect(facts).toHaveLength(3);
    expect(backedFacts(facts, projects.find((p) => p.name === name)), name).toEqual(facts);
  }
});

it("drops a fact when its phrase is gone", () => {
  const { facts } = PROJECT_DEMOS["QA Automation Suite"];
  expect(backedFacts(facts, { description: "has found 9 Confirmed Bugs" }).map((f) => f.value)).toEqual(["9"]);
  expect(backedFacts(facts, null)).toEqual([]);
});

it("has no demo for an unknown or nameless project", () => {
  for (const p of [{ name: "constructor" }, {}, null]) expect(demoFor(p)).toBeUndefined();
});
