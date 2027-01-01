"use client";

import { useEffect, useRef } from "react";
import { clsx } from "clsx";
import BugTest from "@/components/portfolio/BugTest";
import { dispatch, useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { ESCAPED, PLACES } from "@/lib/escapedBugs";
import { ESCAPED_TESTS } from "@/lib/escapedTests";

/**
 * Stands beside a made-up object during the hunt for the escaped bugs: a button to report it, and
 * then what came of it. Shows nothing without a hunt, or for an object that doesn't take part.
 *
 * @param {{ place: string, className?: string }} props
 */
export default function ReportBug({ place, className }) {
  const titleRef = useRef(null);
  const reported = useRef(false);
  const bug = ESCAPED.find((escaped) => escaped.place === place);
  const takesPart = PLACES.includes(place);
  const hunting = useEscapedBugs((now) => now.hunting);
  const isCaught = useEscapedBugs((now) => Boolean(bug && now.caught.includes(bug.id)));
  const isFine = useEscapedBugs((now) => now.fine.includes(place));

  // The hunt only counts bugs that are on the page.
  useEffect(() => {
    if (!takesPart) return undefined;
    dispatch({ type: "place", place, here: true });
    return () => dispatch({ type: "place", place, here: false });
  }, [place, takesPart]);

  // The button that had the focus is gone; its result takes over.
  useEffect(() => {
    if (!isCaught || !reported.current) return;
    reported.current = false;
    titleRef.current?.focus();
  }, [isCaught]);

  if (!hunting || !takesPart) return null;

  if (isCaught) {
    return (
      <div data-testid={`report-${place}`} className={clsx("ground-cream mt-6 rounded-[18px] p-5 text-base leading-snug", className)}>
        <p aria-hidden="true" className="slip-stamp mb-4 ml-1 inline-block border-4 border-current px-3 text-[28px] font-extrabold leading-tight text-[#006B42] [font-stretch:70%]">
          Caught
        </p>
        <p ref={titleRef} tabIndex={-1} className="text-xl font-bold leading-snug">
          <span className="sr-only">Caught: </span>
          {bug.title}
        </p>
        <p className="mt-1">{bug.note}</p>
        <BugTest code={ESCAPED_TESTS[bug.id]} open />
      </div>
    );
  }

  return (
    <div data-testid={`report-${place}`} className={clsx("mt-6 flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <button
        type="button"
        aria-disabled={isFine || undefined}
        onClick={() => {
          if (isFine) return;
          reported.current = true;
          dispatch({ type: "report", place });
        }}
        className="push"
      >
        Report a bug
      </button>
      <p aria-live="polite" className="text-base font-bold">
        {isFine ? "This one works as it should." : null}
      </p>
    </div>
  );
}
