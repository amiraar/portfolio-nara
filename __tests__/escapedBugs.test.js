import { it, expect } from "vitest";
import { ESCAPED, PLACES, allCaught, escapeReducer, inHunt, initialEscape, isLoose, readCaught } from "../lib/escapedBugs.js";

const all = PLACES.reduce((s, place) => escapeReducer(s, { type: "place", place, here: true }), initialEscape());
const run = (state, ...events) => events.reduce(escapeReducer, state);
const start = { type: "start" };
const stop = { type: "stop" };
const report = (place) => ({ type: "report", place });

it("nothing is loose before the start or after the stop", () => {
  const loose = (s) => ESCAPED.filter(({ id }) => isLoose(s, id)).length;
  expect(loose(all)).toBe(0);
  expect(loose(run(all, start))).toBe(5);
  expect(loose(run(all, start, stop))).toBe(0);
});

it("a report catches the bug of that place, once", () => {
  const s = run(all, start, report("claim"), report("claim"));
  expect(s.caught).toEqual(["reminder"]);
  expect(isLoose(s, "reminder")).toBe(false);
  expect(isLoose(s, "limit")).toBe(true);
});

it("a report on a fine place is remembered as fine, until the next hunt", () => {
  const s = run(all, start, report("recall"), report("recall"));
  expect([s.fine, s.caught]).toEqual([["recall"], []]);
  expect(run(s, stop, start).fine).toEqual([]);
});

it("a report without a hunt changes nothing", () => {
  expect(run(all, report("claim"))).toBe(all);
});

it("Stop keeps what was caught, and starting after all five releases them again", () => {
  const stopped = run(all, start, report("claim"), stop);
  expect(run(stopped, start).caught).toEqual(["reminder"]);
  const done = ESCAPED.reduce((s, { place }) => escapeReducer(s, report(place)), run(all, start));
  expect(done.caught).toHaveLength(5);
  expect(run(done, start)).toMatchObject({ caught: [], hunting: true });
});

it("a bug whose place is not on the page leaves the hunt", () => {
  const without = run(all, { type: "place", place: "staff", here: false });
  expect(inHunt(without).map((b) => b.id)).toEqual(["limit", "reminder", "mean", "date"]);
  // All that can be caught are caught: the next start releases them.
  const done = run(without, start, ...["slips", "claim", "scores", "parcel"].map(report));
  expect(run(done, start).caught).toEqual([]);
});

it("Show all five names them without catching them, and a new hunt hides them again", () => {
  const shown = run(all, start, { type: "reveal" });
  expect(shown).toMatchObject({ shown: true, caught: [] });
  expect(run(shown, stop, start).shown).toBe(false);
});

it.each([
  [null, []],
  ["not json", []],
  ['{"a":1}', []],
  ["null", []],
  ['["limit","nonsense","limit",3]', ["limit"]],
])("reads %s from storage", (text, ids) => {
  expect(readCaught(text)).toEqual(ids);
});

// The server's HTML is written before any place has reported itself.
it("counts all five until the page has said which places it has", () => {
  expect(inHunt(initialEscape())).toHaveLength(5);
  expect(allCaught(initialEscape())).toBe(false);
});
