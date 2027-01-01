"use client";

import { useCallback, useEffect, useEffectEvent, useRef } from "react";

/** Whether the visitor's system asks for less motion. Only for event handlers and effects. */
export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Plays a demo once, when half of `ref` is on the screen. Never with reduced motion.
 *
 * @param {import("react").RefObject<Element | null>} ref
 * @param {() => () => void} play starts the demo and returns what stops it
 * @returns {() => void} ends the demo, or keeps it from starting
 */
export function useAutoplay(ref, play) {
  const settled = useRef(false);
  const end = useRef(null);
  const start = useEffectEvent(play);

  useEffect(() => {
    if (prefersCalm()) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1).isIntersecting) return;
        observer.disconnect();
        if (settled.current) return;
        settled.current = true;
        end.current = start();
      },
      { threshold: 0.5 }
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      end.current?.();
    };
  }, [ref]);

  return useCallback(() => {
    settled.current = true;
    end.current?.();
    end.current = null;
  }, []);
}
