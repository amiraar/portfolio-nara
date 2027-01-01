/**
 * lib/demos/testRun.js — a simplified version of a real bug: saving a test run again
 * erased the results of every step that hadn't been touched since the last save.
 */

export const STEPS = ["Open the sign-in page", "Sign in", "Add an item", "Pay", "Check the receipt"];

const START = ["pass", "pass", "fail", null, null];

/** `changed` and `lost` hold step numbers. */
export const newRun = () => ({ marks: START, saved: START, changed: [], lost: [] });

/** @param {"pass" | "fail"} result */
export const mark = (run, index, result) => ({
  ...run,
  marks: run.marks.map((old, i) => (i === index ? result : old)),
  changed: [...new Set([...run.changed, index])],
});

/** @param {"before" | "after"} version before or after the fix */
export function save(run, version) {
  const saved = version === "after" ? run.marks : run.marks.map((result, i) => (run.changed.includes(i) ? result : null));
  const had = (i) => run.saved[i] || run.lost.includes(i);
  return { ...run, saved, changed: [], lost: STEPS.map((_, i) => i).filter((i) => had(i) && !saved[i]) };
}
