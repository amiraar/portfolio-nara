"use client";

import { useState } from "react";
import { PEOPLE, SKILLS, peopleWith } from "@/lib/demos/staff";
import { Note, Outcome, PushButton, RoleDemo } from "@/components/portfolio/demos/kit";
import { useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { isLoose } from "@/lib/escapedBugs";

const toggled = (list, item) => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);

/** Search by skill, bulk delete, restore, and a role that may only look. */
export default function StaffDemo() {
  const [skills, setSkills] = useState(["Laravel"]);
  const [ticked, setTicked] = useState([]);
  const [deleted, setDeleted] = useState([]);
  const [viewOnly, setViewOnly] = useState(false);
  const [message, setMessage] = useState("");

  const [escape] = useEscapedBugs();

  const shown = peopleWith(skills, deleted, isLoose(escape, "filter"));
  // Someone who is filtered out must not be deleted unseen.
  const chosen = shown.filter(({ name }) => ticked.includes(name)).map(({ name }) => name);
  const found = `${shown.length} of ${PEOPLE.length} people ${skills.length ? `know ${skills.join(" and ")}` : "shown"}`;

  return (
    <RoleDemo id="staff" title="Find them, tick them, delete them, get them back">
      <div role="group" aria-label="Skills" className="mt-4 flex flex-wrap gap-2">
        {SKILLS.map((skill) => (
          <button
            key={skill}
            type="button"
            aria-pressed={skills.includes(skill)}
            onClick={() => {
              setSkills(toggled(skills, skill));
              setTicked(chosen);
              setMessage("");
            }}
            className="chip"
          >
            {skill}
          </button>
        ))}
      </div>

      {/* Focusable so that the arrow keys can scroll it */}
      <div role="group" aria-label="People" tabIndex={0} className="staff-list">
        {shown.map(({ name, skills: known }) => (
          <label key={name}>
            <input
              type="checkbox"
              checked={chosen.includes(name)}
              disabled={viewOnly}
              onChange={() => {
                setTicked(toggled(chosen, name));
                setMessage("");
              }}
            />
            <b>{name}</b> <span>{known.join(", ")}</span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <PushButton
          solid
          disabled={viewOnly || chosen.length === 0}
          onClick={() => {
            setDeleted([...deleted, ...chosen]);
            setTicked([]);
            setMessage(`${chosen.length} deleted. Nothing is lost: restore brings them back.`);
          }}
        >
          Delete {chosen.length || "ticked"}
        </PushButton>
        <PushButton
          disabled={viewOnly || deleted.length === 0}
          onClick={() => {
            setMessage(`${deleted.length} restored`);
            setDeleted([]);
          }}
        >
          {deleted.length ? `Restore ${deleted.length}` : "Restore"}
        </PushButton>
        <button
          type="button"
          aria-pressed={viewOnly}
          onClick={() => {
            setViewOnly(!viewOnly);
            setTicked([]);
            setMessage(viewOnly ? "" : "View only: this role can look, but not delete");
          }}
          className="chip"
        >
          View only
        </button>
      </div>
      <Outcome>{message || found}</Outcome>
      <Note>Made-up people. Search, bulk actions, permissions and restore were my part.</Note>
    </RoleDemo>
  );
}
