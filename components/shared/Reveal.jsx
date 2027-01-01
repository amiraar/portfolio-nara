/**
 * components/shared/Reveal.jsx — Fade-and-rise a section's content the first
 * time it scrolls into view (Motion `whileInView`, plays once).
 * Reduced motion is handled by the page-level <MotionConfig reducedMotion="user">.
 */

"use client";

import { motion } from "motion/react";

/**
 * Triggers once the top is a tenth of the screen in. Not a share of the element: a section
 * many screens tall (small phone, 400% zoom) would never show enough of itself.
 *
 * @param {{ children: import("react").ReactNode, className?: string }} props
 */
export default function Reveal({ children, className }) {
  return (
    <motion.div
      data-reveal-section
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
