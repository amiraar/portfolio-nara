/** lib/demos/scores.js — 29 made-up scores; the visitor sets the thirtieth. */

export const SCORES = [
  52, 55, 58, 60, 61, 63, 64, 66, 67, 68, 68, 70, 71, 72, 72, 73, 74, 75, 75, 76, 77, 78, 79, 80, 81, 83, 85, 88, 91,
];

/** @param {number} own the thirtieth score */
export function summary(own) {
  const all = [...SCORES, own].sort((a, b) => a - b);
  const middle = all.length / 2;
  return {
    mean: all.reduce((sum, score) => sum + score, 0) / all.length,
    median: (all[middle - 1] + all[middle]) / 2,
  };
}
