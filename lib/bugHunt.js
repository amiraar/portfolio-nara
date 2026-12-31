/**
 * lib/bugHunt.js — state of "Find the bugs before my scanner does".
 *
 * @typedef {{
 *   run: number,
 *   found: Record<string, true>,
 *   wrong: Record<string, true>,
 *   scan: Record<string, string> | null,
 *   scanning: boolean,
 *   shown: boolean,
 *   openId: string | null,
 *   say: string,
 *   sayId: number,
 * }} Hunt
 *   run — goes up on every restart, so a scan that finishes late can be dropped.
 *   openId — the bug the visitor just found; its test is shown opened.
 *   say — the latest message, read out by screen readers.
 *   sayId — goes up on every pick, so the same message twice in a row is announced twice.
 */

export const BUGS = [
  { id: "search", title: "The search button has no name", note: "a screen reader only says “button”" },
  { id: "promo", title: "The delivery text is too faint", note: "hard to read on this background" },
  { id: "photo", title: "The notebook picture has no description", note: "invisible to a screen reader" },
  {
    id: "soldout",
    title: "You can buy something that is sold out",
    note: "a scanner doesn’t know what sold out means",
  },
  { id: "total", title: "The total is wrong", note: "2 × Rp 25,000 is Rp 50,000" },
  { id: "email", title: "The email field has no label", note: "the hint disappears once you type" },
  { id: "link", title: "The delivery link goes nowhere", note: "it has no destination" },
];

/** @returns {Hunt} */
function newHunt(run) {
  return { run, found: {}, wrong: {}, scan: null, scanning: false, shown: false, openId: null, say: "", sayId: 0 };
}

/** @returns {Hunt} */
export function initialHunt() {
  return newHunt(1);
}

function pick(hunt, id) {
  if (hunt.scanning) return hunt;
  const sayId = hunt.sayId + 1;
  const bug = BUGS.find((b) => b.id === id);
  if (!bug) return { ...hunt, wrong: { ...hunt.wrong, [id]: true }, openId: null, say: "That part is fine.", sayId };
  if (hunt.found[id]) return { ...hunt, openId: id, say: "You already caught that one.", sayId };
  return { ...hunt, found: { ...hunt.found, [id]: true }, openId: id, say: `Caught: ${bug.title}.`, sayId };
}

function scanMessage({ found, shown }, hits) {
  const missedByScanner = BUGS.filter((bug) => !hits[bug.id]);
  const open = missedByScanner.filter((bug) => !found[bug.id]).length;
  const start = `The scanner found ${Object.keys(hits).length}.`;
  if (open > 0 && shown) return `${start} All ${BUGS.length} are listed.`;
  if (open === 0) return `${start} You caught the ${missedByScanner.length} it can’t see.`;
  return open === 1
    ? `${start} 1 more needs a person. Can you see it?`
    : `${start} ${open} more need a person. Can you see them?`;
}

/**
 * @param {Hunt} hunt
 * @param {{ type: "pick", id: string }
 *   | { type: "scanStart" }
 *   | { type: "scanDone", run: number, hits: Record<string, string> }
 *   | { type: "reveal" }
 *   | { type: "restart" }} event
 * @returns {Hunt}
 */
export function huntReducer(hunt, event) {
  switch (event.type) {
    case "pick":
      return pick(hunt, event.id);
    case "scanStart":
      return hunt.scanning ? hunt : { ...hunt, scanning: true, openId: null, say: "Scanning…" };
    case "scanDone":
      if (event.run !== hunt.run || !hunt.scanning) return hunt;
      return { ...hunt, scanning: false, scan: event.hits, say: scanMessage(hunt, event.hits) };
    case "reveal":
      return { ...hunt, shown: true, say: `Those are all ${BUGS.length}.` };
    case "restart":
      return newHunt(hunt.run + 1);
    default:
      return hunt;
  }
}

/**
 * Who found a part, or null while nobody has.
 * @param {Hunt} hunt
 * @param {string} id
 * @returns {"You" | "Scanner" | "You + scanner" | "Missed" | null}
 */
export function finderOf(hunt, id) {
  const byScanner = Boolean(hunt.scan?.[id]);
  if (hunt.found[id]) return byScanner ? "You + scanner" : "You";
  if (byScanner) return "Scanner";
  return hunt.shown && BUGS.some((bug) => bug.id === id) ? "Missed" : null;
}

/**
 * The bugs that are out in the open, in page order.
 * @param {Hunt} hunt
 */
export function knownBugs(hunt) {
  return BUGS.flatMap((bug) => {
    const who = finderOf(hunt, bug.id);
    return who ? [{ id: bug.id, title: bug.title, note: hunt.scan?.[bug.id] ?? bug.note, who }] : [];
  });
}
