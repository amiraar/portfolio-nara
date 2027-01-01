/**
 * lib/demos/recall.js — when a flashcard comes back: SM-2 as in Deutsch Lernen (its src/lib/srs.ts),
 * where the gap already uses the ease that this answer led to.
 */

const KEPT = 7;

export const newCard = () => ({ reviews: 0, ease: 2.5, gap: 0, past: [] });

/**
 * @param {number} quality how well the word was known, from 0 to 5; below 3 is forgotten
 * @returns the card with its next gap in days; `past` keeps the last few for drawing
 */
export function rate({ reviews, ease, gap, past }, quality) {
  const knew = quality >= 3;
  const miss = 5 - quality;
  const newEase = Math.max(1.3, ease + 0.1 - miss * (0.08 + miss * 0.02));
  let next = 1;
  if (knew && reviews === 1) next = 6;
  if (knew && reviews > 1) next = Math.round(gap * newEase);
  return {
    reviews: knew ? reviews + 1 : 0,
    ease: newEase,
    gap: next,
    past: [...past, { gap: next, quality }].slice(-KEPT),
  };
}
