"use client";

import { useState } from "react";
import { AGREED_WEEK, WEEKS, planFor, planMessage, weeks } from "@/lib/demos/schedule";
import { Note, Outcome, RoleDemo, Slider } from "@/components/portfolio/demos/kit";

const share = (count) => `${(count / WEEKS) * 100}%`;

/** Late funding pushes the rest of a programme towards its agreed date. */
export default function ScheduleDemo() {
  const [late, setLate] = useState(0);
  const { funding, prepare, event, spare } = planFor(late);
  const tasks = [
    { name: "Plan", start: 0, length: 3, colour: "#FFB800" },
    { name: "Funding", ...funding, colour: "#FF8AC4" },
    { name: "Prepare", ...prepare, colour: "#00B871" },
    { name: "Event", ...event, colour: "#FF5233" },
  ];
  const inWords = tasks
    .map(({ name, start, length }) => `${name}: week ${start + 1}${length > 1 ? ` to ${start + length}` : ""}`)
    .join(". ");

  return (
    <RoleDemo id="schedule" title="What if the funds come late?">
      <div
        role="img"
        aria-label={`${inWords}. Agreed date: week ${AGREED_WEEK + 1}.`}
        className="schedule"
        style={{ "--week": share(1), "--agreed": share(AGREED_WEEK + 1) }}
      >
        {tasks.map(({ name, start, length, colour }) => (
          <div key={name}>
            <span>{name}</span>
            <div className="schedule-track">
              <i style={{ left: share(start), width: share(length), background: colour }} />
            </div>
          </div>
        ))}
      </div>
      <Slider
        label={`Funding is late by ${weeks(late)}`}
        min={0}
        max={5}
        value={late}
        valueText={`${weeks(late)}: ${planMessage(spare)}`}
        onChange={setLate}
      />
      <Outcome colour={spare >= 2 ? "#006B42" : "#A32E16"}>{planMessage(spare)}</Outcome>
      <Note>A made-up programme. The dashed line is the agreed date.</Note>
    </RoleDemo>
  );
}
