"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { STEPS, mark, newRun, save } from "@/lib/demos/testRun";
import { Choice, DemoBox, HowTo, Note, PushButton } from "@/components/portfolio/demos/kit";

const VERSIONS = [
  { value: "before", label: "Before the fix" },
  { value: "after", label: "After the fix" },
];

/** Saving a test run again: before the fix it loses results, after it none. */
export default function SaveDemo() {
  const [version, setVersion] = useState("before");
  const [run, setRun] = useState(newRun);
  const safe = run.saved.filter(Boolean).length;
  const gone = run.lost.length;
  const title = gone
    ? `Saved again. ${gone} ${gone === 1 ? "result" : "results"} gone.`
    : `${safe} of ${STEPS.length} results safe`;

  return (
    <DemoBox id="save" title={title}>
      <HowTo>Three steps are saved already. Mark another one, then save again.</HowTo>
      <Choice
        label="Version"
        options={VERSIONS}
        value={version}
        onChange={(next) => {
          setVersion(next);
          setRun(newRun());
        }}
      />

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <h5 className="subhead text-xl">Your test run</h5>
          <ul className="run-steps">
            {STEPS.map((step, i) => (
              <li key={step}>
                {step}
                <span className="flex flex-none">
                  {["pass", "fail"].map((result) => (
                    <button
                      key={result}
                      type="button"
                      aria-label={`${step}: ${result}`}
                      aria-pressed={run.marks[i] === result}
                      data-result={result}
                      onClick={() => setRun((now) => mark(now, i, result))}
                    >
                      {result === "pass" ? "P" : "F"}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h5 className="subhead text-xl">What got saved</h5>
          <ul className="run-steps">
            {STEPS.map((step, i) => {
              const state = run.lost.includes(i) ? "lost" : (run.saved[i] ?? "none");
              return (
                <li key={step} className={clsx(state === "lost" && "is-lost")}>
                  {step}
                  <b data-state={state}>{{ pass: "Passed", fail: "Failed", lost: "Lost", none: "Not run" }[state]}</b>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <PushButton solid disabled={run.changed.length === 0} onClick={() => setRun((now) => save(now, version))}>
          Save again
        </PushButton>
        <PushButton onClick={() => setRun(newRun())}>Start over</PushButton>
      </div>
      <Note>A simplified version of the bug, with made-up steps.</Note>
    </DemoBox>
  );
}
