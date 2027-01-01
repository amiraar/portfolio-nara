import { flushSync } from "react-dom";

const topOf = (el) => el.getBoundingClientRect().top;
const seenNow = () => document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find((el) => el.closest("#main"));

/**
 * Makes a change that adds or removes things above the screen, and keeps what is on the screen in
 * its place. Chrome and Firefox do that by themselves (scroll anchoring); Safari on iPhones doesn't.
 *
 * @param {() => void} change a state change
 */
export function holdPlace(change) {
  // What is seen may be removed itself; then the closest thing around it that is left counts.
  const before = [];
  for (let el = seenNow(); el; el = el.parentElement) before.push([el, topOf(el)]);
  flushSync(change);
  const [el, top] = before.find(([seen]) => seen.isConnected) ?? [];
  const moved = el ? topOf(el) - top : 0;
  if (moved) scrollBy({ top: moved, behavior: "instant" });
}
