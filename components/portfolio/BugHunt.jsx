"use client";

import { useEffect, useReducer, useRef } from "react";
import Section from "@/components/shared/Section";
import BugTest from "@/components/portfolio/BugTest";
import SampleShop from "@/components/portfolio/SampleShop";
import { holdPlace } from "@/components/portfolio/holdPlace";
import { dispatch as dispatchEscape, useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { BUGS, huntReducer, initialHunt, knownBugs } from "@/lib/bugHunt";
import { allCaught, caughtIn, inHunt } from "@/lib/escapedBugs";
import { resultDelay } from "@/lib/resultDelay";
import { countWord } from "@/lib/sectionTitles";
import { scanShop } from "@/lib/shopScanner";
import { SHOP_TESTS } from "@/lib/shopTests";

const SCAN_MS = 1500;

export default function BugHunt() {
  const shopRef = useRef(null);
  const [hunt, dispatch] = useReducer(huntReducer, undefined, initialHunt);
  const { run, scanning } = hunt;
  const known = knownBugs(hunt);

  useEffect(() => {
    if (!scanning) return;
    const timer = setTimeout(
      () => dispatch({ type: "scanDone", run, hits: scanShop(shopRef.current) }),
      resultDelay(SCAN_MS)
    );
    return () => clearTimeout(timer);
  }, [run, scanning]);

  return (
    <Section id="bugs" ground="yellow" title="Find the bugs before my scanner does">
      <p className="max-w-[38em] text-xl leading-snug">
        This made-up shop page has seven bugs. Click what looks wrong, then run the scanner. It is a small one
        written for this page, and it really reads the page in your browser.
      </p>

      <div className="mt-10 grid items-start gap-x-[clamp(32px,5vw,72px)] gap-y-10 lg:grid-cols-2">
        <div>
          <p className="mb-4 font-bold">Click anything that looks wrong, or use Tab and Enter.</p>
          <SampleShop ref={shopRef} hunt={hunt} onPick={(id) => dispatch({ type: "pick", id })} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex gap-12">
            <Count who="you" label="You" value={Object.keys(hunt.found).length} />
            <Count who="scanner" label="Scanner" value={hunt.scan ? Object.keys(hunt.scan).length : "?"} />
          </div>

          <p aria-live="polite" className="min-h-[60px] text-[22px] font-bold leading-snug">
            <span key={hunt.sayId}>{hunt.say}</span>
          </p>

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => dispatch({ type: "scanStart" })} className="btn bg-[#0B0907] text-[#F4ECDD]">
              Run the scanner
            </button>
            {hunt.scan && !hunt.shown && known.length < BUGS.length ? (
              <button type="button" onClick={() => dispatch({ type: "reveal" })} className="btn bg-[#FFFDF8]">
                Show what’s left
              </button>
            ) : null}
            <button type="button" onClick={() => dispatch({ type: "restart" })} className="btn border-2 border-current">
              Start over
            </button>
          </div>

          {known.length ? (
            <ul>
              {known.map((bug) => (
                <li key={bug.id} className="border-t border-border py-3">
                  <div className="flex flex-wrap justify-between gap-x-5">
                    <p className="min-w-0 flex-[1_1_240px]">
                      <strong>{bug.title}</strong>
                      <br />
                      {bug.note}
                    </p>
                    <p className="font-bold">{bug.who}</p>
                  </div>
                  <BugTest code={SHOP_TESTS[bug.id]} open={bug.id === hunt.openId} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <GotOut />
    </Section>
  );
}

/** Starts and stops the hunt for the bugs outside this shop (lib/escapedBugs.js). */
function GotOut() {
  const escape = useEscapedBugs();
  const total = inHunt(escape).length;
  const caught = caughtIn(escape).length;
  const number = countWord(total);

  let button = `Find the other ${number.toLowerCase()}`;
  if (caught) button = `Keep looking: ${caught} of ${total} caught`;
  if (allCaught(escape)) button = "Release them again";
  else if (escape.hunting) button = "Stop looking";
  const running = escape.hunting && !allCaught(escape);

  return (
    <div data-needs-js className="mt-[clamp(48px,6vw,88px)] max-w-[46em]">
      <h3 className="headline !text-[clamp(34px,4.2vw,60px)]">{number} more got out.</h3>
      <p className="mt-4 text-xl leading-snug">
        They are not on this shop page. Each one is a rule that went wrong in something made-up on this site, above or
        below.
      </p>
      <button
        type="button"
        onClick={() => holdPlace(() => dispatchEscape({ type: running ? "stop" : "start" }))}
        className="btn mt-6 bg-[#0B0907] text-[#F4ECDD]"
      >
        {button}
      </button>
      <p aria-live="polite" className="mt-3 min-h-[28px] text-lg font-bold">
        {running ? "They are loose. Press “Report a bug” beside anything that behaves wrongly." : null}
      </p>
    </div>
  );
}

function Count({ who, label, value }) {
  return (
    <div>
      <p className="font-bold">{label}</p>
      <p data-testid={`count-${who}`} className="headline !text-[clamp(80px,10vw,144px)]">
        {value}
      </p>
      <p className="mt-1.5">of {BUGS.length}</p>
    </div>
  );
}
