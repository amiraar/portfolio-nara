/**
 * components/shared/Reveal.jsx — Fade-and-rise a section's content the first
 * time it scrolls into view (Motion `whileInView`, plays once).
 * Reduced motion is handled by the page-level <MotionConfig reducedMotion="user">.
 */

"use client";

import { motion } from "motion/react";

/**
 * @param {{ children: import("react").ReactNode, className?: string, amount?: number }} props
 *   amount — share of the element (0–1) that must be visible before it reveals.
 */
export default function Reveal({ children, className, amount = 0.1 }) {
  return (
    <motion.div
      data-reveal-section
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
