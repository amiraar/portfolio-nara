/** lib/demos/scores.js — 29 made-up scores; the visitor sets the thirtieth. */

export const SCORES = [
  52, 55, 58, 60, 61, 63, 64, 66, 67, 68, 68, 70, 71, 72, 72, 73, 74, 75, 75, 76, 77, 78, 79, 80, 81, 83, 85, 88, 91,
];

const PASS = 70;

/**
 * @param {number} own the thirtieth score
 * @param {boolean} loose DELIBERATELY WRONG when true: the bug "mean" of lib/escapedBugs.js
 */
export function summary(own, loose = false) {
  const all = [...SCORES, own].sort((a, b) => a - b);
  const middle = all.length / 2;
  const counted = loose ? all.filter((score) => score >= PASS) : all;
  return {
    mean: all.reduce((sum, score) => sum + score, 0) / counted.length,
    median: (all[middle - 1] + all[middle]) / 2,
  };
}
