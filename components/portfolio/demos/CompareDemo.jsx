"use client";

import { useState } from "react";
import { Note, RoleDemo, Slider } from "@/components/portfolio/demos/kit";

/** A wireframe under a finished screen; the slider moves the line between them. */
export default function CompareDemo() {
  const [line, setLine] = useState(50);

  return (
    <RoleDemo id="compare" title="From wireframe to screen">
      <div aria-hidden="true" className="compare">
        <PharmacyScreen wireframe />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${line}%)` }}>
          <PharmacyScreen />
        </div>
        <i data-testid="compare-line" style={{ left: `${line}%` }} />
      </div>
      <Slider
        label="Drag to compare"
        min={0}
        max={100}
        value={line}
        valueText={`${line}% wireframe`}
        thumb="#00B871"
        onChange={setLine}
      />
      <Note>An illustration, not the hospital&apos;s real screen. The real designs are in Figma, under Projects.</Note>
    </RoleDemo>
  );
}

const WAITING = ["Waiting 4", "Preparing 2", "Handed over 9"];
const QUEUE = ["Queue 12: three medicines", "Queue 13: one medicine", "Queue 14: two medicines"];

/** The same made-up screen twice. As a wireframe the boxes are outlines and the words are bars. */
function PharmacyScreen({ wireframe = false }) {
  const words = (text) => <span>{text}</span>;
  return (
    <div className={wireframe ? "screen is-wireframe" : "screen"}>
      <p className="screen-bar">{words("Outpatient pharmacy")}</p>
      <div className="screen-body">
        <div>
          {WAITING.map((text, i) => (
            <p key={text} style={i === 0 ? { "--fill": "#FFB800" } : undefined}>
              {words(text)}
            </p>
          ))}
        </div>
        <div>
          {QUEUE.map((text) => (
            <p key={text}>{words(text)}</p>
          ))}
          <div className="screen-actions">
            <p style={{ "--fill": "#FF8AC4" }}>{words("Ask the doctor")}</p>
            <p style={{ "--fill": "#00B871" }}>{words("Hand over")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
