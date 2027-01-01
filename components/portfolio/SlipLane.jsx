"use client";

import { useRef, useState } from "react";
import { clsx } from "clsx";
import ReportBug from "@/components/portfolio/ReportBug";
import { useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { isLoose } from "@/lib/escapedBugs";
import { LIMIT, SLIPS, decide, rupiah, slipMessage } from "@/lib/slips";

const TURNS = ["-2.5deg", "1.5deg", "-0.8deg"];

/**
 * A row of made-up requests that moves behind the name. Clicking one stamps it.
 * The requests are in the row three times, so that it can loop on wide screens;
 * only the first copy can be focused and is read by screen readers.
 */
export default function SlipLane() {
  const laneRef = useRef(null);
  const [stamped, setStamped] = useState({});
  const [last, setLast] = useState(null); // the last slip that was clicked
  const [paused, setPaused] = useState(false);
  const [escape] = useEscapedBugs();
  const loose = isLoose(escape, "limit");
  const message = last
    ? slipMessage(last, Boolean(stamped[last.id]), loose)
    : `Click a made-up request to stamp it. The limit is ${rupiah(LIMIT)}.`;

  function toggleStamp(slip) {
    setStamped({ ...stamped, [slip.id]: !stamped[slip.id] });
    setLast(slip);
  }

  // A slip that has moved off to the left can't be scrolled back to, because the row
  // is moved by a transform. So keyboard focus puts the row at its start (data-held,
  // globals.css), and the slip is scrolled into view from there.
  function handleFocus(e) {
    if (!e.target.matches(":focus-visible")) return;
    laneRef.current.dataset.held = "";
    e.target.scrollIntoView({ inline: "start", block: "nearest" });
  }

  function handleBlur(e) {
    const lane = laneRef.current;
    if (lane.contains(e.relatedTarget) || !("held" in lane.dataset)) return;
    delete lane.dataset.held;
    lane.scrollLeft = 0;
  }

  return (
    <div data-testid="slip-lane-area">
      <div
        ref={laneRef}
        data-testid="slip-lane"
        role="group"
        aria-label="Made-up budget requests"
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={clsx("slip-lane -mt-[18px] pb-7 pt-[18px]", paused && "is-paused")}
      >
        <div className="slip-track flex w-max">
          {SLIPS.map((slip, i) => (
            <button
              key={slip.id}
              type="button"
              data-slip={slip.id}
              onClick={() => toggleStamp(slip)}
              className={SLIP_CLASS}
              style={{ rotate: TURNS[i % 3] }}
            >
              <SlipContent slip={slip} stamped={stamped[slip.id]} loose={loose} />
            </button>
          ))}
          {[...SLIPS, ...SLIPS].map((slip, i) => (
            <div
              key={`copy-${i}`}
              aria-hidden="true"
              data-slip={slip.id}
              onClick={() => toggleStamp(slip)}
              className={SLIP_CLASS}
              style={{ rotate: TURNS[(i % SLIPS.length) % 3] }}
            >
              <SlipContent slip={slip} stamped={stamped[slip.id]} loose={loose} />
            </div>
          ))}
        </div>
      </div>

      <div data-slip-controls className="site-width flex flex-wrap items-center gap-x-5 font-mono text-sm">
        <div aria-live="polite">{message}</div>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className="min-h-[44px] underline underline-offset-4 motion-reduce:hidden"
        >
          {paused ? "Move the slips" : "Pause the slips"}
        </button>
      </div>
      {/* As wide as the tagline, so that it never lies under the portrait */}
      <div className="site-width">
        <ReportBug place="slips" className="max-w-[600px] lg:max-w-[min(600px,46vw)]" />
      </div>
    </div>
  );
}

const SLIP_CLASS =
  "relative ml-[22px] flex h-[196px] w-[256px] flex-none scroll-ml-6 scroll-mt-[calc(var(--nav-height)+16px)] cursor-pointer flex-col bg-[#FFFDF8] px-[18px] py-3.5 text-left text-[#0B0907] shadow-[5px_6px_0_rgb(11_9_7/0.22)] hover:bg-white";

function SlipContent({ slip, stamped, loose }) {
  const approved = decide(slip.amount, loose) === "approved";
  return (
    <>
      <span className="border-b border-dashed border-current pb-2 font-mono text-sm leading-tight">Request {slip.id}</span>
      <span className="mt-auto text-[19px] font-bold leading-tight">{slip.title}</span>
      <span className="mt-1 font-mono text-base font-bold">{rupiah(slip.amount)}</span>
      {stamped ? (
        <span
          className={clsx(
            "slip-stamp absolute right-3 top-[66px] border-4 border-current bg-[#FFFDF8] px-2.5 py-0.5 text-[28px] font-extrabold leading-tight [font-stretch:70%]",
            approved ? "text-[#006B42]" : "text-[#A32E16]"
          )}
        >
          {approved ? "Approved" : "Rejected"}
        </span>
      ) : null}
    </>
  );
}
