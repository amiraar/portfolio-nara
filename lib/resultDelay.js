/**
 * How long a toy waits before showing a result. Visitors who prefer reduced
 * motion see nothing move, so they shouldn't have to wait for it either.
 *
 * @param {number} ms
 * @returns {number}
 */
export function resultDelay(ms) {
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return calm ? 120 : ms;
}
