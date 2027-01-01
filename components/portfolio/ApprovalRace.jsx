"use client";

import { useEffect, useReducer, useRef } from "react";
import { clsx } from "clsx";
import Section from "@/components/shared/Section";
import { ARRIVAL_MS, initialRace, raceReducer, resultWord, screenFor } from "@/lib/approvalRace";
import { resultDelay } from "@/lib/resultDelay";

/** Delivers an approver's decision after its delay. A new round cancels what is still on its way. */
function useArrival(id, race, dispatch) {
  const { round } = race;
  const { phase } = race.people[id];
  useEffect(() => {
    if (phase !== "sent") return;
    const timer = setTimeout(() => dispatch({ type: "arrive", id, round }), resultDelay(ARRIVAL_MS[id]));
    return () => clearTimeout(timer);
  }, [id, round, phase, dispatch]);
}

/**
 * Plays a round when the hero's "Break something" is pressed (`start_approval_race`).
 * It scrolls to the controls rather than the heading: on a phone the heading and
 * text fill the screen, and the result would be out of sight. The controls' scroll
 * margin includes 20px for the section's entrance, which may still be rising by that much.
 */
function useStartFromHero({ controlsRef, sendRef, resultRef }, dispatch) {
  useEffect(() => {
    let observer;
    function onStart(e) {
      e.preventDefault(); // tells the hero the click is handled
      observer?.disconnect();
      sendRef.current.focus({ preventScroll: true });
      controlsRef.current.scrollIntoView();
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        dispatch({ type: "sendBoth" });
      });
      observer.observe(resultRef.current);
    }
    window.addEventListener("start_approval_race", onStart);
    return () => {
      observer?.disconnect();
      window.removeEventListener("start_approval_race", onStart);
    };
  }, [controlsRef, sendRef, resultRef, dispatch]);
}

export default function ApprovalRace() {
  const [race, dispatch] = useReducer(raceReducer, undefined, initialRace);
  const controlsRef = useRef(null);
  const sendRef = useRef(null);
  const resultRef = useRef(null);
  useStartFromHero({ controlsRef, sendRef, resultRef }, dispatch);
  useArrival(1, race, dispatch);
  useArrival(2, race, dispatch);

  const { request, checkOn, people, log } = race;
  const bothDone = people[1].phase === "done" && people[2].phase === "done";

  return (
    <Section
      id="approve"
      ground={request.lost ? "rust" : "green"}
      title="Try to approve this twice"
      className="transition-colors duration-300"
    >
      <p className="max-w-[38em] text-xl leading-snug">
        Two people open the same budget request and both decide. The reimbursement system I work on checks a
        request’s stage before every change. Here you can switch that check off. The request is made up.
      </p>

      <div
        ref={controlsRef}
        data-testid="race-controls"
        className="mt-8 flex scroll-mt-[calc(var(--nav-height)+36px)] flex-wrap items-center gap-x-5 gap-y-3"
      >
        <button
          ref={sendRef}
          type="button"
          onClick={() => dispatch({ type: "sendBoth" })}
          className="btn bg-[#FFD98A] text-[#0B0907]"
        >
          Send both at once
        </button>
        <button type="button" onClick={() => dispatch({ type: "newRequest" })} className="btn bg-[#0B0907] text-[#F4ECDD]">
          New request
        </button>
        <CheckSwitch on={checkOn} onToggle={() => dispatch({ type: "toggleCheck" })} />
        <p>Or use Tab and Enter.</p>
      </div>

      <div className="ground-ink mt-6 rounded-[20px] p-[clamp(16px,2.6vw,36px)]">
        {/* The word keeps its space while empty, so nothing jumps when it appears */}
        <div
          ref={resultRef}
          data-testid="race-result"
          className="flex flex-wrap items-end gap-x-6 gap-y-2 sm:flex-nowrap"
        >
          <p className="headline min-h-[0.94em] w-full !text-[clamp(64px,12vw,168px)] text-accent sm:w-auto">
            {resultWord(race)}
          </p>
          <p className="text-xl leading-tight">{request.lost === 1 ? "1 decision lost" : "0 decisions lost"}</p>
        </div>

        <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <h3 className="font-mono text-base">On the server</h3>
          <p className="subhead text-3xl capitalize">{request.stage}</p>
          <p>{request.by ? `Decided by approver ${request.by}` : "Nobody has decided yet"}</p>
        </div>

        <div className="mt-4 grid gap-[clamp(16px,2.6vw,36px)] md:grid-cols-2">
          <ApproverScreen id={1} race={race} dispatch={dispatch} />
          <ApproverScreen id={2} race={race} dispatch={dispatch} />
        </div>
      </div>

      <div aria-live="polite" className="mt-8 min-h-[116px] space-y-1 text-xl leading-snug">
        {log.length ? log.map((entry) => <p key={entry}>{entry}</p>) : <p>Nothing has reached the server yet.</p>}
        {bothDone ? (
          <p className="pt-2 font-bold text-accent">
            {checkOn ? "Now switch the check off and do it again." : "That is why the check exists."}
          </p>
        ) : null}
      </div>
    </Section>
  );
}

function CheckSwitch({ on, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex min-h-[48px] items-center gap-3 text-lg font-bold"
    >
      <span aria-hidden="true" className={clsx("relative h-8 w-[60px] flex-none rounded-full", on ? "bg-[#FFD98A]" : "bg-[#0B0907]")}>
        <span className={clsx("absolute top-1 h-6 w-6 rounded-full", on ? "left-8 bg-[#0B0907]" : "left-1 bg-[#F4ECDD]")} />
      </span>
      {on ? "Stage check is on" : "Stage check is off"}
    </button>
  );
}

function ApproverScreen({ id, race, dispatch }) {
  const { phase, action } = race.people[id];
  const { title, note } = screenFor(race, id);
  const used = phase !== "idle";
  // aria-disabled, not disabled: a disabled button would drop keyboard focus.
  const decide = (choice) => ({
    type: "button",
    "aria-disabled": used,
    onClick: () => dispatch({ type: "send", id, action: choice }),
  });

  return (
    <div>
      <div className="relative h-16 overflow-hidden" aria-hidden="true">
        {phase === "sent" ? (
          <span
            key={race.round}
            className="race-slip absolute left-1/2 top-2.5 -ml-14 w-28 rounded-[10px] bg-[#FFD98A] py-2 text-center font-bold capitalize text-[#0B0907]"
            style={{ animationDuration: `${ARRIVAL_MS[id]}ms` }}
          >
            {action}
          </span>
        ) : null}
      </div>
      <div className="ground-cream rounded-[16px] px-6 pb-6 pt-5">
        <h3 className="font-mono text-sm text-text-muted">Approver {id}’s screen</h3>
        <p className="mt-3 text-xl font-semibold">Team lunch, Rp 750,000</p>
        <p className="subhead text-[32px]">{title}</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button {...decide("approve")} className={clsx("btn bg-[#0E4B3A] text-[#F4ECDD]", used && "opacity-45")}>
            Approve
          </button>
          <button {...decide("reject")} className={clsx("btn bg-[#0B0907] text-[#F4ECDD]", used && "opacity-45")}>
            Reject
          </button>
        </div>
        <p className="mt-4 min-h-[56px]">{note}</p>
      </div>
    </div>
  );
}
