/**
 * lib/shopScanner.js — the small accessibility scanner behind the bug hunt.
 *
 * It reads the sample shop's DOM and computed styles in the visitor's browser.
 * Nothing here knows which parts are broken.
 */

const MIN_CONTRAST = 4.5;

/** @param {string} color computed colour, e.g. "rgb(1, 2, 3)" or "rgba(0, 0, 0, 0)" */
const channels = (color) => (color.match(/[\d.]+/g) ?? []).map(Number);

/** WCAG relative luminance */
function luminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** The nearest opaque background behind an element. */
function backgroundOf(el) {
  for (let node = el; node; node = node.parentElement) {
    const color = channels(getComputedStyle(node).backgroundColor);
    if (color.length === 3 || color[3] === 1) return color;
  }
  return [255, 255, 255];
}

function contrastOf(el) {
  const text = luminance(channels(getComputedStyle(el).color));
  const ground = luminance(backgroundOf(el));
  return (Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05);
}

const hasOwnText = (el) => [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());

/**
 * @param {Element} root the sample shop
 * @returns {Record<string, string>} what is wrong, by the part's data-spot
 */
export function scanShop(root) {
  const hits = {};
  // Only the shop itself: the click targets and marks on top of it are not part of the page being tested.
  const each = (selector, check) => {
    for (const el of root.querySelectorAll(selector)) {
      if (!el.closest("[data-sample]")) continue;
      const problem = check(el);
      const spot = problem && el.closest("[data-spot]");
      if (spot) hits[spot.dataset.spot] = problem;
    }
  };

  each("*", (el) => {
    if (!hasOwnText(el)) return null;
    const contrast = contrastOf(el);
    if (!(contrast < MIN_CONTRAST)) return null;
    return `contrast ${(Math.floor(contrast * 10) / 10).toFixed(1)}:1, needs ${MIN_CONTRAST}:1`;
  });
  each("button", (el) => (!(el.getAttribute("aria-label") || el.textContent).trim() ? "button without a name" : null));
  each("input", (el) => (!el.getAttribute("aria-label") && !el.labels?.length ? "field without a label" : null));
  each("svg[role=img]", (el) => (!el.getAttribute("aria-label") ? "picture without a description" : null));
  each("a", (el) => (["", "#", null].includes(el.getAttribute("href")) ? "link without a destination" : null));

  return hits;
}
