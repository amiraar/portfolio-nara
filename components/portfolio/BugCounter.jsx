"use client";

import { useRef, useState } from "react";
import { holdPlace } from "@/components/portfolio/holdPlace";
import { dispatch, useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { allCaught, caughtIn, inHunt } from "@/lib/escapedBugs";
import { countWord } from "@/lib/sectionTitles";

/** How many of the escaped bugs are caught, in the corner across from Kaia. Only during a hunt. */
export default function BugCounter() {
  const hunting = useEscapedBugs((now) => now.hunting);
  return hunting ? <Counter /> : null;
}

function Counter() {
  const escape = useEscapedBugs();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const bugs = inHunt(escape);
  const caught = caughtIn(escape);
  const done = allCaught(escape);
  const number = countWord(bugs.length).toLowerCase();

  /** For a button that disappears once it is used: the focus moves to the counter. */
  function act(type) {
    holdPlace(() => dispatch({ type }));
    toggleRef.current.focus();
  }

  function stop() {
    holdPlace(() => dispatch({ type: "stop" }));
    document.getElementById("main").focus({ preventScroll: true });
  }

  function handleKeyDown(e) {
    if (e.key !== "Escape" || !open) return;
    setOpen(false);
    toggleRef.current.focus();
  }

  return (
    <div data-testid="bug-counter" onKeyDown={handleKeyDown} className="fixed bottom-5 left-5 z-40">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        // The border keeps it visible on every section colour, like Kaia's.
        className="flex h-[52px] items-center rounded-full border-2 border-[#FFFDF8] bg-[#0B0907] px-5 text-lg font-bold text-[#FFFDF8]"
      >
        Bugs: {caught.length} of {bugs.length}
      </button>

      {open ? (
        // After the button, so that Tab goes into it. It ends above Kaia's button.
        <section
          aria-label="Escaped bugs"
          className="ground-paper absolute bottom-16 left-0 max-h-[calc(100dvh-180px)] w-[min(360px,calc(100vw-40px))] overflow-y-auto rounded-[20px] border-2 border-[#0B0907] p-5 text-base leading-snug"
        >
          {done ? (
            <p className="font-bold">
              All {number} caught. An accessibility scan finds none of them: each breaks a rule that only a person or a
              test knows.
            </p>
          ) : null}
          <ul>
            {bugs.map((bug) => (
              <li key={bug.id} className="border-b border-border py-3 first:pt-0">
                {caught.includes(bug) ? (
                  <>
                    <strong className="text-[#006B42]">Caught</strong>
                    <br />
                    {bug.title}
                  </>
                ) : escape.shown ? (
                  <>
                    {bug.title}
                    <br />
                    <a href={`#${bug.section}`} onClick={() => setOpen(false)} className="font-bold underline underline-offset-4">
                      {bug.where}
                    </a>
                  </>
                ) : (
                  bug.hint
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {done ? (
              <button type="button" onClick={() => act("start")} className="push">
                Release them again
              </button>
            ) : null}
            {!done && !escape.shown ? (
              <button type="button" onClick={() => act("reveal")} className="push">
                Show all {number}
              </button>
            ) : null}
            <button type="button" onClick={stop} className="push">
              Stop
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
