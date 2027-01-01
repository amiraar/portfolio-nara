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
  expect(backedFacts(facts, { description: "has found 9 Confirmed Bugs", how: "Re-checked by hand" }).map((f) => f.value)).toEqual(["9"]);
  expect(backedFacts(facts, null)).toEqual([]);
});

it("drops a fact when one of the phrases behind it is gone", () => {
  for (const [name, text, gone] of [
    ["QA Automation Suite", "confirmed bugs, each re-checked by hand", /[^.]*re-checked by hand[^.]*\./gi],
    ["Deutsch Lernen", "AI providers: when one hits its limit, the next takes over", /[^.]*next provider takes over[^.]*\./gi],
  ]) {
    const project = projects.find((p) => p.name === name);
    const edited = JSON.parse(JSON.stringify(project).replace(gone, ""));
    const left = backedFacts(PROJECT_DEMOS[name].facts, edited).map((f) => f.text);
    expect(left, name).toHaveLength(2);
    expect(left).not.toContain(text);
  }
});

it("has no demo for an unknown or nameless project", () => {
  for (const p of [{ name: "constructor" }, {}, null]) expect(demoFor(p)).toBeUndefined();
});
