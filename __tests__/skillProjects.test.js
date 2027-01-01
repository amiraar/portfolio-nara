import { it, expect } from "vitest";
import { projectsFor } from "../lib/skillProjects.js";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults.js";

const names = (skill, projects) => projectsFor(skill, projects).map((p) => p.name);

it("matches whole tags, ignoring case", () => {
  const projects = [{ name: "A", tags: ["playwright"] }, { name: "B", tags: ["Playwright Test"] }, { name: "C", tags: ["GoFr"] }];
  expect(names("Playwright", projects)).toEqual(["A"]);
  expect(names("Go", projects)).toEqual([]);
});
it("knows the two names that differ", () => {
  expect(names("Prisma ORM", [{ name: "A", tags: ["Prisma"] }])).toEqual(["A"]);
  expect(names("Laravel", [{ name: "A", tags: ["Laravel 12"] }])).toEqual(["A"]);
});
it("survives missing tags and projects", () => {
  expect(projectsFor("Go", [{ name: "A" }, { name: "B", tags: null }])).toEqual([]);
  expect(projectsFor("Go", undefined)).toEqual([]);
  expect(projectsFor("Go", [null, { name: "A", tags: "Go" }, { name: "B", tags: [null, "Go"] }])).toEqual([{ name: "B", tags: [null, "Go"] }]);
  expect(projectsFor(null, [{ name: "A", tags: ["Go"] }])).toEqual([]);
});
it("finds a project for 26 of the 42 default skills", () => {
  const skills = Object.values(PORTFOLIO_DEFAULTS.skills.skills).flat();
  expect(skills).toHaveLength(42);
  expect(skills.filter((s) => projectsFor(s, PORTFOLIO_DEFAULTS.projects).length)).toHaveLength(26);
});
