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
      carryGradient(ref.current);
      animate(chars, {
        y: ["100%", "0%"],
        duration: 750,
        ease: "out(3)",
        delay: stagger(30),
      });
    });
    return () => scope.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller supplies deps
  }, deps);
}

/**
 * Split letters are inline-block boxes, which a parent's `background-clip: text`
 * no longer paints through. Give each letter inside a `.gradient-text` element the
 * gradient itself, sized to the whole element and shifted by the letter's offset,
 * so the word still shows one continuous gradient. Call before letters move.
 * splitText's revert() restores the original HTML, which undoes this too.
 * @param {HTMLElement} root
 */
function carryGradient(root) {
  root.querySelectorAll(".gradient-text").forEach((wordEl) => {
    const box = wordEl.getBoundingClientRect();
    wordEl.querySelectorAll("[data-char]").forEach((charEl) => {
      const offset = charEl.getBoundingClientRect().left - box.left;
      charEl.classList.add("gradient-text");
      charEl.style.backgroundSize = `${box.width}px 100%`;
      charEl.style.backgroundPosition = `${-offset}px 0`;
    });
  });
}
