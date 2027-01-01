import { describe, it, expect } from "vitest";
import { splitProjects } from "../lib/featuredProjects.js";

const p = (name, highlight = false) => ({ name, highlight });

describe("splitProjects", () => {
  it("features highlighted projects, in list order", () =>
    expect(splitProjects([p("a"), p("b", true), p("c", true)])).toEqual({
      featured: [p("b", true), p("c", true)],
      others: [p("a")],
    }));

  it("features the first four when none is highlighted", () =>
    expect(splitProjects(["a", "b", "c", "d", "e"].map((n) => p(n))).others).toEqual([p("e")]));

  it("features the projects with a demo when none is highlighted", () => {
    const names = ["Reimbursement & Budget System", "b", "c", "Test Management Platform", "QA Automation Suite", "Deutsch Lernen"];
    const { featured, others } = splitProjects(names.map((n) => p(n)));
    expect(featured.map((x) => x.name)).toEqual([names[0], names[3], names[4], names[5]]);
    expect(others.map((x) => x.name)).toEqual(["b", "c"]);
  });

  it("survives missing content", () => expect(splitProjects(undefined)).toEqual({ featured: [], others: [] }));
});
