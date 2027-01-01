import { it, expect } from "vitest";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults.js";
import { roleDemoFor } from "../lib/roleDemos.js";

it("gives each default role its demo", () =>
  expect(PORTFOLIO_DEFAULTS.experience.map(roleDemoFor)).toEqual(["systems", "staff", "compare", "schedule", "scores"]));

it("gives an unknown or empty role none", () => {
  for (const exp of [{ company: "Other", role: "Developer" }, { company: null, role: null }, {}]) {
    expect(roleDemoFor(exp)).toBeNull();
  }
});
