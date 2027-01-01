"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { copiesFor, experienceTape, projectTape } from "@/lib/tapeFacts";
import { usePortfolioContent } from "@/lib/usePortfolioContent";

const TAPES = {
  projects: { factsOf: projectTape, ground: "yellow", turn: "-1.4deg" },
  experience: { factsOf: experienceTape, ground: "pink", turn: "1.2deg" },
};

/**
 * A strip of moving facts across the edge between two sections. Every fact is also in the
 * text of those sections, so screen readers skip the strip.
 *
 * @param {{ section: "projects" | "experience" }} props whose facts, and after which section
 */
export default function Tape({ section }) {
  const { data } = usePortfolioContent(section, PORTFOLIO_DEFAULTS[section]);
  const [paused, setPaused] = useState(false);
  const { factsOf, ground, turn } = TAPES[section];
  const facts = factsOf(data);
  if (!facts.length) return null;
  const copies = copiesFor(facts);

  return (
    <div className="tape-box">
      <div data-testid={`tape-${section}`} className={clsx("tape", `ground-${ground}`, paused && "is-paused")} style={{ rotate: turn }}>
        <div aria-hidden="true" className="tape-track" style={{ "--copy": `${-100 / copies}%` }}>
          {Array.from({ length: copies }, (_, copy) => (
            <div key={copy}>
              {facts.map((fact) => (
                <span key={fact}>{fact}</span>
              ))}
            </div>
          ))}
        </div>
        <button
          type="button"
          data-needs-js
          aria-label={paused ? "Move the facts" : "Pause the moving facts"}
          onClick={() => setPaused(!paused)}
          className="tape-button"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
            <path d={paused ? "M3 1l14 8-14 8z" : "M2 1h5v16H2zM11 1h5v16h-5z"} />
          </svg>
        </button>
      </div>
    </div>
  );
}
