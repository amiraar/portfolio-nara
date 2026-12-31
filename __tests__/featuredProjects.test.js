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

  it("survives missing content", () => expect(splitProjects(undefined)).toEqual({ featured: [], others: [] }));
});
