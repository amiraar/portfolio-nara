"use client";

import { useRef } from "react";
import { motion, stagger } from "motion/react";
import SlipLane from "@/components/portfolio/SlipLane";
import { useSplitTextIntro } from "@/components/portfolio/useSplitTextIntro";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { TEST_RESULTS } from "@/lib/testResults";

// Entrance: items rise in one after another, 100ms apart, starting after 150ms.
const HERO_CONTAINER = {
  hidden: {},
  visible: { transition: { delayChildren: stagger(0.1, { startDelay: 0.15 }) } },
};
const HERO_ITEM = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } },
};

/**
 * Asks the approval race to play its first round. The race cancels the event to
 * say it took over; otherwise the click stays a plain link to the section.
 */
function startRace(e) {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const takenOver = !window.dispatchEvent(new CustomEvent("start_approval_race", { cancelable: true }));
  if (takenOver) e.preventDefault();
}

export default function Hero() {
  const { data } = usePortfolioContent("hero", PORTFOLIO_DEFAULTS.hero);

  const nameParts = (data.name ?? "").trim().split(/\s+/).filter(Boolean);
  const [firstName = "", secondName = ""] = nameParts;
  const remainingName = nameParts.slice(2).join(" ");

  const nameRef = useRef(null);
  // Trimmed so stray whitespace from the CMS does not remount or re-split the name.
  const nameKey = nameParts.join(" ");
  useSplitTextIntro(nameRef, [nameKey]);

  return (
    <section
      id="hero"
      className="ground-tomato isolate overflow-x-clip pb-[clamp(56px,7vw,96px)] pt-[calc(var(--nav-height)+clamp(28px,4vw,56px))]"
    >
      <motion.div variants={HERO_CONTAINER} initial="hidden" animate="visible">
        {/* In front of the slips, but clicks go through to them. */}
        <div className="site-width pointer-events-none relative z-10">
          {/* key: a new name remounts the heading, so React never patches
              text nodes that splitText has replaced */}
          <motion.h1
            key={nameKey}
            ref={nameRef}
            data-hero-item
            variants={HERO_ITEM}
            className="headline !text-[clamp(36px,13.2vw,188px)] !leading-[0.9] [overflow-wrap:anywhere] [text-wrap:wrap]"
          >
            {firstName}
            {secondName ? (
              <>
                {" "}
                <em className="not-italic text-accent">{secondName}</em>
              </>
            ) : null}
            {remainingName ? ` ${remainingName}` : null}
          </motion.h1>
        </div>

        <div className="-mt-[clamp(12px,4.2vw,60px)]">
          <SlipLane />
        </div>

        <div className="site-width mt-6 grid gap-x-[clamp(32px,6vw,88px)] gap-y-10 lg:grid-cols-2">
          <div>
            <motion.p
              data-hero-item
              variants={HERO_ITEM}
              className="text-[clamp(21px,2vw,27px)] font-medium leading-snug [text-wrap:pretty]"
            >
              {data.tagline}
            </motion.p>
            <motion.div data-hero-item variants={HERO_ITEM} className="mt-7 flex flex-wrap gap-3">
              <a href="#approve" onClick={startRace} className="btn bg-[#0B0907] text-[#F4ECDD]">
                Break something
              </a>
              <a href="#projects" className="btn border border-current hover:text-accent">
                See projects
              </a>
            </motion.div>
          </div>

          <motion.div data-hero-item variants={HERO_ITEM}>
            <h2 className="font-bold">The tests behind this website</h2>
            <table className="mt-3 w-full border-collapse font-mono text-sm">
              <tbody>
                {TEST_RESULTS.rows.map(({ label, value }) => (
                  <tr key={label} className="border-t border-border">
                    <th scope="row" className="w-1/2 py-3 pr-4 text-left font-normal text-text-muted">
                      {label}
                    </th>
                    <td className="py-3">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 font-mono text-sm text-text-muted">
              Run on {TEST_RESULTS.date}.{" "}
              <a
                href={TEST_RESULTS.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-text-primary underline underline-offset-4"
              >
                See the run on GitHub
              </a>
            </p>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
