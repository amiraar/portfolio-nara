/**
 * lib/escapedBugs.js — the five bugs that got out of the sample shop.
 *
 * THEIR FAULTS ARE DELIBERATE: don't fix them. Each is a made-up rule that goes wrong, and only
 * while a visitor hunts for them. The wrong variants stand beside the right ones, behind a
 * parameter called `loose`, in lib/slips.js and lib/demos/. e2e/escaped-bugs.spec.js proves
 * that each test shown to visitors fails with its bug and passes without it.
 */

/** In page order. `place` is the made-up object the bug is in; `where` says it in words. */
export const ESCAPED = [
  {
    id: "limit",
    place: "slips",
    section: "hero",
    title: "A request exactly at the limit is rejected",
    note: "Up to and including Rp 2,000,000 should pass. The check said “less than” instead of “at most”.",
    hint: "A request right on the edge gets the wrong stamp.",
    where: "The slips at the top",
  },
  {
    id: "reminder",
    place: "claim",
    section: "projects",
    title: "Reminders go out after the decision",
    note: "The reminder never looked at whether someone had decided.",
    hint: "Someone keeps hearing about a thing that is settled.",
    where: "The request over 20 days, in Projects",
  },
  {
    id: "filter",
    place: "staff",
    section: "experience",
    title: "The search lists someone who doesn’t match",
    note: "One row was left over from an earlier search.",
    hint: "A search finds one person too many.",
    where: "The staff table, in an Experience folder",
  },
  {
    id: "mean",
    place: "scores",
    section: "experience",
    title: "The mean is above the highest possible score",
    note: "It added all 30 scores, then divided by only those of 70 or more.",
    hint: "An average that no student could reach.",
    where: "The 30 scores, in an Experience folder",
  },
  {
    id: "date",
    place: "parcel",
    section: "contact",
    title: "The parcel arrives on a day that doesn’t exist",
    note: "February has 28 or 29 days. Nobody checked the date.",
    hint: "A day that is on no calendar.",
    where: "The parcel label, in Contact",
  },
];

/** The made-up objects that can be reported. Three of them are fine. */
export const PLACES = ["slips", "claim", "recall", "staff", "compare", "schedule", "scores", "parcel"];

/**
 * @typedef {{
 *   hunting: boolean,
 *   shown: boolean,
 *   caught: string[],
 *   fine: string[],
 *   places: string[],
 * }} Escape
 *   shown — "Show all five" was pressed in this hunt.
 *   caught — bug ids; the only part that outlives a visit.
 *   fine — places reported in this hunt that have no bug.
 *   places — those on the page now. Which demos there are depends on the dashboard's content.
 */

/** @param {string[]} caught @returns {Escape} */
export function initialEscape(caught = []) {
  return { hunting: false, shown: false, caught, fine: [], places: [] };
}

/**
 * The bugs that can be found on this page: all of them, until the first place has reported itself.
 * @param {Escape} state
 */
export const inHunt = ({ places }) => (places.length ? ESCAPED.filter(({ place }) => places.includes(place)) : ESCAPED);

/** @param {Escape} state */
export const caughtIn = (state) => inHunt(state).filter(({ id }) => state.caught.includes(id));

/** @param {Escape} state */
export const allCaught = (state) => caughtIn(state).length === inHunt(state).length;

/** Whether a bug is at work now. @param {Escape} state @param {string} id */
export const isLoose = (state, id) => state.hunting && !state.caught.includes(id);

/**
 * @param {Escape} state
 * @param {{ type: "start" } | { type: "stop" } | { type: "reveal" }
 *   | { type: "report", place: string }
 *   | { type: "place", place: string, here: boolean }} event
 * @returns {Escape}
 */
export function escapeReducer(state, event) {
  switch (event.type) {
    case "start":
      return { ...state, hunting: true, shown: false, fine: [], caught: allCaught(state) ? [] : state.caught };
    case "stop":
      return { ...state, hunting: false };
    case "reveal":
      return { ...state, shown: true };
    case "report":
      return state.hunting ? report(state, event.place) : state;
    case "place": {
      const others = state.places.filter((place) => place !== event.place);
      return { ...state, places: event.here ? [...others, event.place] : others };
    }
    default:
      return state;
  }
}

function report(state, place) {
  const bug = ESCAPED.find((escaped) => escaped.place === place);
  const key = bug ? "caught" : "fine";
  const entry = bug?.id ?? place;
  return state[key].includes(entry) ? state : { ...state, [key]: [...state[key], entry] };
}

/** The caught bugs from the browser's storage. Anything else in there is ignored. @param {string | null} text */
export function readCaught(text) {
  try {
    const ids = JSON.parse(text);
    return Array.isArray(ids) ? ESCAPED.map(({ id }) => id).filter((id) => ids.includes(id)) : [];
  } catch {
    return [];
  }
}
