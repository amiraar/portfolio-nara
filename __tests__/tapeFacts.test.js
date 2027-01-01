import { describe, expect, it } from "vitest";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { copiesFor, experienceTape, projectTape } from "@/lib/tapeFacts";

describe("the moving facts", () => {
  it("the default content backs every fact", () => {
    expect(projectTape(PORTFOLIO_DEFAULTS.projects)).toHaveLength(7);
    expect(projectTape(PORTFOLIO_DEFAULTS.projects).slice(-2)).toEqual(["16 projects", "3 apps live to try"]);
    expect(experienceTape(PORTFOLIO_DEFAULTS.experience)).toHaveLength(6);
  });

  it("leaves out what the content doesn't say", () => {
    expect(projectTape([{ name: "x" }])).toEqual([]);
    expect(projectTape(undefined)).toEqual([]);
    expect(experienceTape(null)).toEqual(["lab sessions for five courses"]);
    expect(experienceTape([])).toEqual(["lab sessions for five courses"]);
  });

  it("repeats a short tape more often than a long one", () => {
    expect(copiesFor(projectTape(PORTFOLIO_DEFAULTS.projects))).toBeGreaterThanOrEqual(2);
    expect(copiesFor(["two approval paths"])).toBeGreaterThan(10);
  });
});
