/** lib/contrast.js — WCAG contrast between two colours. A colour is [red, green, blue], each 0–255. */

/** WCAG relative luminance */
export function luminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** From 1 (the same colour) to 21 (black on white). */
export function contrast(a, b) {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** The least contrast WCAG AA asks of normal text. */
export const MIN_CONTRAST = 4.5;

/** One decimal, rounded down: 4.49 must not read as the 4.5 that would pass. */
export const shownRatio = (ratio) => (Math.floor(ratio * 10) / 10).toFixed(1);

/** @param {number} h degrees @param {number} s 0–1 @param {number} l 0–1 */
export function hslToRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}
