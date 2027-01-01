import { describe, expect, it } from "vitest";
import { answered, fitLens, hit, piles, pointOn, QUESTIONS, scattered, SHEETS } from "@/lib/desk";

describe("the certificate desk", () => {
  const desk = { width: 1440, height: 800 };
  const cards = SHEETS.map(({ page }) => ({ width: 346, height: (346 * page.height) / page.width }));

  it("finds the same spot on a turned sheet again", () => {
    const places = scattered(false);
    places.forEach((place, i) => {
      const found = hit(pointOn(place, 0.3, 0.8, desk, cards[i]), [place], desk, [cards[i]]);
      expect(found.u).toBeCloseTo(0.3);
      expect(found.v).toBeCloseTo(0.8);
    });
  });

  it("turns a sheet clockwise, like CSS does", () => {
    const place = { x: 0.5, y: 0.5, turn: 90, z: 1 };
    const point = pointOn(place, 1, 0.5, { width: 1000, height: 1000 }, { width: 400, height: 200 });
    expect(point.x).toBeCloseTo(0.5);
    expect(point.y).toBeCloseTo(0.7);
  });

  it("takes the topmost sheet, and nothing beside the sheets", () => {
    const pile = [1, 3, 2].map((z) => ({ x: 0.5, y: 0.5, turn: 0, z }));
    expect(hit({ x: 0.5, y: 0.5 }, pile, desk, cards).index).toBe(1);
    expect(hit({ x: 0.01, y: 0.01 }, pile, desk, cards)).toBeNull();
  });

  it("keeps the whole glass on the desk", () => {
    expect(fitLens({ x: 0.99, y: 0.5 }, 160, desk)).toEqual({ x: 1 - 160 / 1440, y: 0.5 });
    expect(fitLens({ x: 0.5, y: 0.5 }, 160, desk)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("knows each answer and has a place for every sheet", () => {
    expect(SHEETS).toHaveLength(8);
    for (const slim of [true, false]) for (const places of [scattered(slim), piles(slim)]) expect(places).toHaveLength(8);
    QUESTIONS.forEach(({ sheet, areas: [[l, t, r, b]] }, i) =>
      expect(answered({ index: sheet, u: (l + r) / 2, v: (t + b) / 2 })).toBe(i));
    expect(answered({ index: 0, u: 0.99, v: 0.01 })).toBe(-1);
    expect(answered(null)).toBe(-1);
  });

  it("names a page only when its certificate has several", () => {
    expect(SHEETS[0].name).toBe("START Bootcamp — Certificate of Completion");
    expect(SHEETS[3].name).toBe("Lab Assistant, Even semester 2023/2024");
  });
});
