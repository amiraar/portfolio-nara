"use client";

import { useEffect, useReducer, useRef } from "react";
import Section from "@/components/shared/Section";
import SampleShop from "@/components/portfolio/SampleShop";
import { BUGS, huntReducer, initialHunt, knownBugs } from "@/lib/bugHunt";
import { resultDelay } from "@/lib/resultDelay";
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
                  <details open={bug.id === hunt.openId} className="mt-2">
                    <summary className="cursor-pointer py-1 font-semibold underline underline-offset-4">
                      The Playwright test that catches it
                    </summary>
                    {/* tabIndex: long lines scroll sideways, so the block must be reachable by keyboard */}
                    <pre tabIndex={0} className="ground-ink mt-2 overflow-x-auto rounded-[10px] p-4 font-mono text-sm">
                      <code>{SHOP_TESTS[bug.id]}</code>
                    </pre>
                  </details>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </Section>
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
