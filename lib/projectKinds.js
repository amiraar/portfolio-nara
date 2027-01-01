/** lib/projectKinds.js — the filters and the tile widths of the other projects. */

const isFigma = (link) => /figma\.com/i.test(link);

const TESTS = {
  All: () => true,
  "At work": ({ type, metric }) => /internal|client|company/i.test(`${type ?? ""} ${metric ?? ""}`),
  "On my own": ({ type }) => /personal/i.test(type ?? ""),
  "Live to try": ({ link }) => Boolean(link) && !isFigma(link) && !/github\.com/i.test(link),
  "Designed in Figma": ({ link }) => isFigma(link ?? ""),
};

export const KINDS = Object.keys(TESTS);

/** @param {{ type?: string, metric?: string, link?: string }} project @param {string} kind one of KINDS */
export const isKind = (project, kind) => TESTS[kind](project);

/**
 * How many columns each tile takes: two with a screenshot. Then the last narrow ones are
 * widened until the final row is full.
 *
 * @param {{ screenshots?: string[] }[]} projects
 * @returns {(1 | 2)[]}
 */
export function tileSpans(projects, columns = 4) {
  const spans = projects.map(({ screenshots }) => (screenshots?.length ? 2 : 1));
  const used = spans.reduce((sum, span) => sum + span, 0);
  let missing = (columns - (used % columns)) % columns;
  for (let i = spans.length - 1; i >= 0 && missing > 0; i--) {
    if (spans[i] === 2) continue;
    spans[i] = 2;
    missing--;
  }
  return spans;
}
