"use client";

import Reveal from "@/components/shared/Reveal";

/**
 * A full-width section of the public page: solid ground colour, large heading,
 * and one reveal when it first scrolls into view.
 *
 * @param {{
 *   id: string,
 *   ground: "night" | "cream" | "tomato" | "green" | "yellow" | "violet" | "pink" | "rust",
 *   title: import("react").ReactNode,
 *   className?: string,
 *   loud?: boolean,
 *   children?: import("react").ReactNode,
 * }} props `night` follows the theme (paper in light mode); the others don't change.
 *   `loud` gives a giant heading. Only the heading is revealed: the children follow it at full
 *   width, and bring their own side and bottom padding.
 */
export default function Section({ id, ground, title, className = "", loud = false, children }) {
  if (loud) {
    return (
      <section id={id} className={`ground-${ground} overflow-x-clip pt-[clamp(56px,7vw,104px)] ${className}`}>
        <Reveal className="site-wide">
          <h2 className="headline headline-huge mb-[clamp(28px,4vw,56px)]">{title}</h2>
        </Reveal>
        {children}
      </section>
    );
  }

  return (
    <section id={id} className={`ground-${ground} overflow-x-clip py-[clamp(56px,7vw,104px)] ${className}`}>
      <Reveal className="site-width">
        <h2 className="headline mb-[clamp(28px,4vw,56px)]">{title}</h2>
        {children}
      </Reveal>
    </section>
  );
}
