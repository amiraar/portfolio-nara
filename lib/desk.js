import { CERTIFICATES } from "@/lib/certificates";

/**
 * lib/desk.js
 * The certificates as sheets on a desk, and what lies under a magnifier.
 * A place is the centre of a sheet as a share of the desk (0 to 1), a turn in
 * degrees, and an order. Sizes are in px: { width, height }.
 */

/** One sheet per page. */
export const SHEETS = CERTIFICATES.flatMap((certificate) =>
  certificate.pages.map((page) => ({
    certificate,
    page,
    name: certificate.pages.length > 1 ? `${certificate.title}, ${page.caption}` : certificate.title,
  }))
);

// x, y, turn
const WIDE = [
  [0.13, 0.26, -6], [0.38, 0.22, 4], [0.63, 0.28, -4], [0.87, 0.25, 6],
  [0.14, 0.72, 5], [0.39, 0.76, -4], [0.62, 0.71, 3], [0.86, 0.75, -5],
];
const SLIM = [
  [0.27, 0.12, -5], [0.74, 0.14, 4], [0.27, 0.33, 3], [0.73, 0.36, -4],
  [0.28, 0.56, -3], [0.74, 0.59, 4], [0.27, 0.78, 3], [0.72, 0.82, -3],
];

/** Every sheet lying loose. More sheets than places: the places are used again. */
export function scattered(slim) {
  const table = slim ? SLIM : WIDE;
  return SHEETS.map((_, i) => {
    const [x, y, turn] = table[i % table.length];
    return { x, y, turn, z: i + 1 };
  });
}

/** Work certificates in one pile, the others in a second one: beside it, or under it on a slim desk. */
export function piles(slim) {
  const count = {};
  return SHEETS.map(({ certificate: { group } }, i) => {
    const k = (count[group] = (count[group] ?? -1) + 1);
    const work = group === "work";
    return {
      x: slim ? 0.3 + 0.13 * k : (work ? 0.16 : 0.63) + 0.07 * k,
      y: slim ? (work ? 0.2 : 0.64) + 0.045 * k : 0.32 + 0.12 * k,
      turn: k % 2 ? 3 : -3,
      z: i + 1,
    };
  });
}

/** The point of the desk under a spot on a sheet; `u` and `v` go from 0 to 1 across the sheet. */
export function pointOn(place, u, v, desk, card) {
  const angle = (place.turn * Math.PI) / 180;
  const dx = (u - 0.5) * card.width;
  const dy = (v - 0.5) * card.height;
  return {
    x: place.x + (dx * Math.cos(angle) - dy * Math.sin(angle)) / desk.width,
    y: place.y + (dx * Math.sin(angle) + dy * Math.cos(angle)) / desk.height,
  };
}

/** The topmost sheet under a point of the desk, and where on that sheet. */
export function hit(point, places, desk, cards) {
  let top = null;
  places.forEach((place, index) => {
    const angle = (-place.turn * Math.PI) / 180;
    const dx = (point.x - place.x) * desk.width;
    const dy = (point.y - place.y) * desk.height;
    const u = (dx * Math.cos(angle) - dy * Math.sin(angle)) / cards[index].width + 0.5;
    const v = (dx * Math.sin(angle) + dy * Math.cos(angle)) / cards[index].height + 0.5;
    if (u < 0 || u > 1 || v < 0 || v > 1) return;
    if (!top || place.z > places[top.index].z) top = { index, u, v };
  });
  return top;
}

const between = (value, min, max) => Math.min(max, Math.max(min, value));

/** The nearest point where a lens of this radius is on the desk as a whole. */
export function fitLens(point, radius, desk) {
  const [rx, ry] = [radius / desk.width, radius / desk.height];
  return { x: between(point.x, rx, 1 - rx), y: between(point.y, ry, 1 - ry) };
}

const sheetOf = (id, page) => SHEETS.findIndex((s) => s.certificate.id === id && s.certificate.pages.indexOf(s.page) === page);

/** What to look for. `areas` are where the answer stands on the sheet: left, top, right, bottom. */
export const QUESTIONS = [
  {
    question: "On what day did the bootcamp end?",
    answer: "18 August 2025",
    sheet: sheetOf("softwareseni-start", 0),
    areas: [[0.27, 0.53, 0.42, 0.61], [0.07, 0.65, 0.23, 0.73]],
  },
  {
    question: "Who signed as AIESEC in UGM’s president?",
    answer: "Dhita Chandra",
    sheet: sheetOf("aiesec-future-leaders", 0),
    areas: [[0.12, 0.83, 0.37, 0.96]],
  },
  {
    question: "When was the last lab certificate signed?",
    answer: "30 August 2024",
    sheet: sheetOf("lab-assistant", 2),
    areas: [[0.61, 0.65, 0.87, 0.74]],
  },
];

/** The question that a `hit` answers, or -1. */
export function answered(found) {
  if (!found) return -1;
  return QUESTIONS.findIndex(
    ({ sheet, areas }) =>
      sheet === found.index &&
      areas.some(([left, top, right, bottom]) => found.u >= left && found.u <= right && found.v >= top && found.v <= bottom)
  );
}
