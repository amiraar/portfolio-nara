"use client";

import { useEffect } from "react";

const whenIdle = (run) => (window.requestIdleCallback ? requestIdleCallback(run) : setTimeout(run, 200));

/**
 * Ends the skipped layout of the sections below the screen (globals.css), one section per
 * idle moment. At the first click it ends for all of them at once: a link to a section only
 * lands right when everything above that section has its real height. Not at pointerdown:
 * the page could then move under the finger, and the click would be lost.
 */
export function useIdleLayout() {
  useEffect(() => {
    const waiting = [...document.querySelectorAll("#main > section")];
    const layOut = (section) => section.setAttribute("data-laid-out", "");
    const finish = () => waiting.splice(0).forEach(layOut);
    const next = () => {
      if (!waiting.length) return;
      layOut(waiting.shift());
      whenIdle(next);
    };

    addEventListener("click", finish, { capture: true, once: true });
    whenIdle(next);
    return () => {
      waiting.length = 0;
      removeEventListener("click", finish, true);
    };
  }, []);
}
