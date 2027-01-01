/** lib/demos/colour.js — eight made-up sections that share one text colour. */

import { MIN_CONTRAST, contrast, hslToRgb, shownRatio } from "@/lib/contrast";

export const SATURATION = 0.75;

export const SAMPLES = [
  { name: "Contacts", ground: "#FFFDF8" },
  { name: "Deals", ground: "#FFE08A" },
  { name: "Tasks", ground: "#D7F5E6" },
  { name: "Calendar", ground: "#FFD3E8" },
  { name: "Reports", ground: "#E4DCFF" },
  { name: "Inbox", ground: "#FFFFFF" },
  { name: "Notes", ground: "#FFD1C7" },
  { name: "Settings", ground: "#F4ECDD" },
];

/** Lightness in percent at which every section passes, and at which none does, in each of HUES. */
export const FIXED = 18;
export const BROKEN = 64;
export const HUES = [
  { name: "Green", hue: 155 },
  { name: "Blue", hue: 225 },
  { name: "Red", hue: 8 },
  { name: "Violet", hue: 262 },
];

const fromHex = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * @param {number} hue degrees
 * @param {number} lightness 0–1
 * @returns {{ name: string, ground: string, ratio: string, passes: boolean }[]}
 */
export function checkSamples(hue, lightness) {
  const text = hslToRgb(hue, SATURATION, lightness);
  return SAMPLES.map(({ name, ground }) => {
    const ratio = contrast(text, fromHex(ground));
    return { name, ground, ratio: shownRatio(ratio), passes: ratio >= MIN_CONTRAST };
  });
}
