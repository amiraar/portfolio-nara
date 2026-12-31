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
      animate(chars, {
        // The clip box is taller than the line (globals.css), so start below it.
        y: ["125%", "0%"],
        duration: 750,
        ease: "out(3)",
        delay: stagger(30),
      });
    });
    return () => scope.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller supplies deps
  }, deps);
}
