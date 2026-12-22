/**
 * components/portfolio/useSplitTextIntro.js — Letters of an element rise in one
 * after another (Anime.js splitText + animate + stagger).
 *
 * Follows Anime.js's documented React pattern: build everything inside
 * createScope().add() in useEffect, and call scope.revert() on cleanup. The
 * TextSplitter registers itself with the active scope, so revert() also restores
 * the element's original HTML. Visitors who prefer reduced motion get no split.
 *
 * The element's React `key` should change whenever its text does, so React
 * replaces the node instead of patching text nodes that splitText replaced.
 */

"use client";

import { useEffect } from "react";
import { animate, createScope, splitText, stagger } from "animejs";

/**
 * @param {import("react").RefObject<HTMLElement>} ref element whose text is split
 * @param {unknown[]} deps re-run (revert + split again) when these change
 */
export function useSplitTextIntro(ref, deps) {
  useEffect(() => {
    if (!ref.current) return;
    const scope = createScope({
      root: ref,
      mediaQueries: { reduceMotion: "(prefers-reduced-motion)" },
    }).add((self) => {
      if (self.matches.reduceMotion) return;
      // wrap: "clip" puts each letter in an overflow-clipped box, so it rises
      // from below its own baseline instead of overlapping the line above.
      const { chars } = splitText(ref.current, { chars: { wrap: "clip" } });
      const root = ref.current;
      carryGradient(root);
      animate(chars, {
        y: ["100%", "0%"],
        duration: 750,
        ease: "out(3)",
        delay: stagger(30),
      });
      // Letter widths change when the web font swaps in or the font-size clamp
      // follows the viewport, so measure the gradient again on both.
      let active = true;
      const remeasure = () => active && carryGradient(root);
      const observer = new ResizeObserver(remeasure);
      observer.observe(root);
      root.querySelectorAll(".gradient-text:not([data-char])").forEach((el) => observer.observe(el));
      document.fonts?.ready.then(remeasure);
      // A function returned here runs when the scope reverts.
      return () => {
        active = false;
        observer.disconnect();
      };
    });
    return () => scope.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller supplies deps
  }, deps);
}

/**
 * Split letters are inline-block boxes, which a parent's `background-clip: text`
 * no longer paints through. Give each letter inside a `.gradient-text` element the
 * gradient itself, sized to the whole element and shifted by the letter's offset,
 * so the word still shows one continuous gradient. Safe to call again after
 * layout changes (letters only move vertically, so x offsets stay valid).
 * splitText's revert() restores the original HTML, which undoes this too.
 * @param {HTMLElement} root
 */
function carryGradient(root) {
  root.querySelectorAll(".gradient-text:not([data-char])").forEach((wordEl) => {
    const box = wordEl.getBoundingClientRect();
    wordEl.querySelectorAll("[data-char]").forEach((charEl) => {
      const offset = charEl.getBoundingClientRect().left - box.left;
      charEl.classList.add("gradient-text");
      charEl.style.backgroundSize = `${box.width}px 100%`;
      charEl.style.backgroundPosition = `${-offset}px 0`;
      // Never tile: a stale size would otherwise restart the gradient mid-word.
      charEl.style.backgroundRepeat = "no-repeat";
    });
  });
}
