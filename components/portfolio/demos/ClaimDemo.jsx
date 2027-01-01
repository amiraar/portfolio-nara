"use client";

import { useEffect, useRef, useState } from "react";
import { LAST_DAY, claimView, decide, newClaim, setDay } from "@/lib/demos/claim";
import { Choice, DemoBox, HowTo, Note, PushButton, Slider } from "@/components/portfolio/demos/kit";
import { useAutoplay } from "@/components/portfolio/demos/useAutoplay";
import { useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { isLoose } from "@/lib/escapedBugs";

const PATHS = [
  { value: "ask", label: "Ask first" },
  { value: "pay", label: "Pay first, claim later" },
];

const STAMP_COLOUR = {
  Submitted: "#5B2EFF",
  Approved: "#006B42",
  Completed: "#006B42",
  Rejected: "#A32E16",
  Overdue: "#A32E16",
};

/** A reimbursement request over twenty days: reminders, decisions, and a late receipt. */
export default function ClaimDemo() {
  const [claim, setClaim] = useState(() => newClaim("ask"));
  const logRef = useRef(null);
  const [escape] = useEscapedBugs();
  const { status, log, can } = claimView(claim, isLoose(escape, "reminder"));
  const title = `Day ${claim.day}: ${status.toLowerCase()}`;

  const stop = useAutoplay(logRef, () => {
    let day = 0;
    const timer = setInterval(() => {
      day += 1;
      setClaim((now) => setDay(now, day));
      if (day === 6) clearInterval(timer);
    }, 450);
    return () => clearInterval(timer);
  });

  // The log stays at its newest line.
  useEffect(() => {
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log.length]);

  const act = (action) => setClaim((now) => decide(now, action));

  return (
    <DemoBox id="claim" title={title} onUse={stop}>
      <HowTo>Drag the days forward. The system chases people, so Finance doesn&apos;t have to.</HowTo>
      <Choice label="Approval path" options={PATHS} value={claim.path} onChange={(path) => setClaim(newClaim(path))} />

      <div className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="ground-cream relative min-h-[252px] p-4 shadow-[5px_6px_0_rgb(11_9_7/0.22)] leading-tight [rotate:-1.5deg]">
          <p className="font-mono text-sm">Request 2051</p>
          <p className="subhead mt-2 text-[28px]">Team dinner</p>
          <p className="mt-2 whitespace-nowrap text-[clamp(28px,6.4cqi,40px)] font-extrabold leading-none [font-stretch:66%]">Rp 1,800,000</p>
          <p className="mt-2 text-base font-semibold">{claim.path === "ask" ? "Event on day 8" : "Paid out of pocket"}</p>
          <p
            key={status}
            className="slip-stamp absolute bottom-4 right-3 border-4 border-current bg-[#f4ecdd] px-3 text-[34px] font-extrabold leading-tight [font-stretch:66%]"
            style={{ color: STAMP_COLOUR[status] }}
          >
            {status}
          </p>
        </div>
        {/* Focusable so that the arrow keys can scroll it */}
        <ul ref={logRef} tabIndex={0} aria-label="History of the request" className="claim-log ground-ink">
          {log.map(([day, text], i) => (
            <li key={i}>
              <b>Day {day}</b> <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>

      <Slider
        label="Day"
        min={0}
        max={LAST_DAY}
        value={claim.day}
        valueText={title}
        thumb="#00B871"
        onChange={(day) => setClaim((now) => setDay(now, day))}
      />
      <p aria-hidden="true" className="flex justify-between font-mono text-sm">
        <span>Day 0</span>
        <span>Day {LAST_DAY}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <PushButton solid disabled={!can.approve} onClick={() => act("approve")}>
          Approve
        </PushButton>
        <PushButton disabled={!can.reject} onClick={() => act("reject")}>
          Reject
        </PushButton>
        <PushButton disabled={!can.receipt} onClick={() => act("receipt")}>
          Add receipt
        </PushButton>
        <PushButton onClick={() => setClaim(newClaim(claim.path))}>Start over</PushButton>
      </div>
      <Note>A made-up request with made-up day counts, based on what the real system does.</Note>
    </DemoBox>
  );
}
