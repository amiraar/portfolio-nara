"use client";

import { useState } from "react";
import { SCORES, summary } from "@/lib/demos/scores";
import { Note, Outcome, RoleDemo, Slider } from "@/components/portfolio/demos/kit";
import { useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { isLoose } from "@/lib/escapedBugs";

const MEAN = "#A32E16";
const MEDIAN = "#006B42";
/** Scores in a picture 640 wide, in columns of four points each */
const WIDTH = 640;
const STEP = 4;
const x = (score) => 20 + score * 6;

/** One outlier pulls the mean; the median hardly moves. */
export default function ScoresDemo() {
  const [own, setOwn] = useState(74);
  const [escape] = useEscapedBugs();
  const { mean, median } = summary(own, isLoose(escape, "mean"));

  const heights = {};
  const dots = [...SCORES.map((score) => ({ score })), { score: own, own: true }]
    .sort((a, b) => a.score - b.score)
    .map(({ score, own: mine }) => {
      const column = Math.round(score / STEP);
      heights[column] = (heights[column] ?? 0) + 1;
      return { mine, cx: x(column * STEP), cy: 190 - (heights[column] - 1) * 23 };
    });

  return (
    <RoleDemo id="scores" title="One score moves the average. Not the middle.">
      <svg
        viewBox={`0 0 ${WIDTH} 210`}
        role="img"
        aria-label="Scores of 30 made-up students, from 0 to 100, with the mean and the median"
        className="mt-4 block h-auto w-full rounded-[10px] bg-[#f4ecdd]"
      >
        {dots.map(({ mine, cx, cy }, i) => (
          <circle key={i} cx={cx} cy={cy} r="10.5" fill={mine ? "#5B2EFF" : "#0B0907"} />
        ))}
        <path d={`M14 204H${WIDTH - 14}`} stroke="#0B0907" strokeWidth="4" />
        <path d={`M${x(mean)} 8V204`} stroke={MEAN} strokeWidth="5" />
        <path d={`M${x(median)} 8V204`} stroke={MEDIAN} strokeWidth="5" strokeDasharray="12 6" />
      </svg>
      <p aria-hidden="true" className="flex justify-between font-mono text-sm">
        <span>0</span>
        <span>100</span>
      </p>
      <Slider label={`One student's score: ${own}`} min={0} max={100} value={own} thumb="#5B2EFF" onChange={setOwn} />
      <Outcome>
        <span style={{ color: MEAN }}>Mean {mean.toFixed(1)}</span>,{" "}
        <span style={{ color: MEDIAN }}>median {median.toFixed(1)}</span>
      </Outcome>
      <Note>
        Mean (solid line) and median (dashed) of 30 made-up scores, from the statistics course. The violet dot is the
        student you move.
      </Note>
    </RoleDemo>
  );
}
