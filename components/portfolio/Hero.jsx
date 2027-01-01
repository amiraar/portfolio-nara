"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, stagger } from "motion/react";
import SlipLane from "@/components/portfolio/SlipLane";
import { useSplitTextIntro } from "@/components/portfolio/useSplitTextIntro";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { TEST_RESULTS } from "@/lib/testResults";
import portrait from "@/public/profile/portrait.webp";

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

  const nameRef = useRef(null);
  // Normalised so stray whitespace from the CMS does not remount or re-split the name.
  const name = (data.name ?? "").trim().split(/\s+/).join(" ");
  useSplitTextIntro(nameRef, [name]);

  return (
    <section id="hero" className="ground-tomato isolate overflow-x-clip">
      <motion.div variants={HERO_CONTAINER} initial="hidden" animate="visible">
        <div data-testid="hero-stage" className="relative pt-[calc(var(--nav-height)+clamp(28px,4vw,56px))]">
          {/* In front of the slips, but clicks go through to them. */}
          <div className="site-width pointer-events-none relative z-10">
            {/* key: a new name remounts the heading, so React never patches
                text nodes that splitText has replaced */}
            <motion.h1
              key={name}
              ref={nameRef}
              data-hero-item
              variants={HERO_ITEM}
              className="headline !text-[clamp(36px,13.2vw,188px)] !leading-[0.9] [overflow-wrap:anywhere] [text-wrap:wrap]"
            >
              {name}
            </motion.h1>
          </div>

          <div className="-mt-[clamp(12px,4.2vw,60px)]">
            <SlipLane />
          </div>

          <div className="site-width mt-5 lg:pb-[clamp(48px,6vw,88px)]">
            <div className="max-w-[600px] lg:max-w-[min(600px,46vw)]">
              <motion.p
                data-hero-item
                variants={HERO_ITEM}
                className="text-[clamp(20px,1.9vw,26px)] font-medium leading-snug [text-wrap:pretty]"
              >
                {data.tagline}
              </motion.p>
              <motion.div data-hero-item variants={HERO_ITEM} className="mt-7 flex flex-wrap gap-3">
                <a href="#approve" onClick={startRace} className="btn bg-[#0B0907] text-[#F4ECDD]">
                  Break something
                </a>
                <a href="#projects" className="btn border border-current">
                  See projects
                </a>
              </motion.div>
            </div>
          </div>

          {/* Cut off on its right side, so it touches the screen edge. Not a hero item:
              fading in the largest image would delay the page's largest paint. */}
          <Image
            src={portrait}
            alt="Mohammad Amirul Kurniawan Putranto at graduation"
            loading="eager"
            sizes="(min-width: 1024px) 40vw, 84vw"
            className="pointer-events-none relative z-10 ml-auto h-auto w-[84%] max-w-[420px] lg:absolute lg:bottom-0 lg:right-0 lg:w-[clamp(380px,40vw,640px)] lg:max-w-none"
          />
        </div>

        <motion.div data-hero-item variants={HERO_ITEM} className="ground-ink">
          <div className="site-width py-7 font-mono text-sm">
            <h2 className="font-bold">The tests behind this website</h2>
            <dl className="mt-3 grid gap-x-7 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
              {TEST_RESULTS.rows.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-text-muted">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-text-muted">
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
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
