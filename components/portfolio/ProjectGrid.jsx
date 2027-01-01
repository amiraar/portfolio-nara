"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { KINDS, isKind, tileSpans } from "@/lib/projectKinds";
import { restTitle } from "@/lib/sectionTitles";
import { brightGround } from "@/components/portfolio/brightGrounds";

/** Ground of each tile, so that no colour stands next to itself in the usual four columns. */
const COLOURS = [1, 2, 3, 0, 2, 0, 1, 3, 0, 2, 3, 1];

/**
 * The projects without a panel, as a grid of coloured tiles with filters.
 *
 * @param {{ projects: object[], onOpen: (active: { project: object, opener: HTMLElement }) => void }} props
 */
export default function ProjectGrid({ projects, onOpen }) {
  const [chosen, setChosen] = useState("All");
  const kinds = KINDS.filter((kind) => projects.some((project) => isKind(project, kind)));
  // The dashboard's content can arrive after a choice, and may have no match for it.
  const kind = kinds.includes(chosen) ? chosen : "All";
  const shown = projects.map((project, index) => ({ project, index })).filter(({ project }) => isKind(project, kind));
  const spans = tileSpans(shown.map(({ project }) => project));

  return (
    <div className="ground-ink site-wide py-[clamp(64px,8vw,120px)]">
      <h3 className="headline text-[clamp(52px,9vw,168px)] leading-[0.88]">{restTitle(projects.length)}</h3>

      {kinds.length > 1 ? (
        <div role="group" aria-label="Filter the projects" data-needs-js className="mt-8 flex flex-wrap gap-3">
          {kinds.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === kind}
              onClick={() => setChosen(name)}
              className={clsx(
                "min-h-[44px] rounded-full border-2 px-4 py-1.5 font-bold",
                name === kind ? "border-[#ffb800] bg-[#ffb800] text-[#0b0907]" : "border-text-primary"
              )}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
      <p aria-live="polite" className="mt-5">
        Showing {shown.length} of {projects.length}. Open one for the whole story.
      </p>

      <div data-testid="project-grid" className="tile-grid">
        {shown.map(({ project, index }, i) => (
          <ProjectTile
            key={`${project.name}-${index}`}
            project={project}
            ground={brightGround(COLOURS[index % COLOURS.length])}
            wide={spans[i] === 2}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  );
}

function ProjectTile({ project, ground, wide, onOpen }) {
  const screenshot = project.screenshots?.[0];

  return (
    <article className={clsx("tile", `ground-${ground}`, wide && "tile-wide", screenshot && "tile-pictured")}>
      <h4 className="tile-title">
        {/* ::after makes the whole tile clickable */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={(e) => onOpen({ project, opener: e.currentTarget })}
          className="text-left [font-stretch:inherit] after:absolute after:inset-0 after:z-10 after:content-['']"
        >
          {project.name}
        </button>
      </h4>
      {screenshot ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={screenshot} alt="" loading="lazy" />
      ) : null}
      <div className="tile-foot">
        {project.metric ? (
          <p className="mb-2 inline-block rounded-full bg-text-primary px-2.5 py-0.5 text-[15px] font-bold text-background">{project.metric}</p>
        ) : null}
        {project.type ? <p className="font-mono text-sm">{project.type}</p> : null}
      </div>
    </article>
  );
}
