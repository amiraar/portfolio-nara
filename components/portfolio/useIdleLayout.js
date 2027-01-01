"use client";

import { useEffect } from "react";

const whenIdle = (run) => (window.requestIdleCallback ? requestIdleCallback(run) : setTimeout(run, 200));
const topOf = (section) => section.getBoundingClientRect().top;
// Not pointerdown: the page could then move under the finger, and the click would be lost.
const STARTS = ["scroll", "keydown", "click"];

/**
 * Ends the skipped layout of the sections below the screen (globals.css), one section per
 * idle moment while the page is at its top. At the first scroll, key, or click it ends for
 * all of them at once: from then on, a section above the screen that gets its real height
 * would move the page, and a link would land in the wrong place.
 */
export function useIdleLayout() {
  useEffect(() => {
    const sections = [...document.querySelectorAll("#main > section")];
    const waiting = [...sections];
    const layOut = (section) => section.setAttribute("data-laid-out", "");
    const stop = () => STARTS.forEach((type) => removeEventListener(type, finish, true));
    const finish = () => {
      stop();
      if (!waiting.length) return;
      // The section on the screen stays where it is.
      const seen = sections.findLast((section) => topOf(section) <= innerHeight / 2) ?? sections[0];
      const before = topOf(seen);
      waiting.splice(0).forEach(layOut);
      const moved = topOf(seen) - before;
      if (moved) scrollBy({ top: moved, behavior: "instant" });
    };
    const next = () => {
      // Checked here too: this can run between a jump and its scroll event, or after a reload
      // that put the page back where it was.
      if (scrollY > 0 || !waiting.length) return finish();
      layOut(waiting.shift());
      whenIdle(next);
    };

    STARTS.forEach((type) => addEventListener(type, finish, true));
    whenIdle(next);
    return () => {
      waiting.length = 0;
      stop();
    };
  }, []);
}
