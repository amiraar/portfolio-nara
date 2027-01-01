"use client";

import { backedFacts } from "@/lib/backedFacts";
import { demoFor } from "@/lib/projectDemos";
import { caseStudyOf, linkLabel, originOf } from "@/lib/projectText";
import { brightGround } from "@/components/portfolio/brightGrounds";
import ClaimDemo from "@/components/portfolio/demos/ClaimDemo";
import ColourDemo from "@/components/portfolio/demos/ColourDemo";
import RecallDemo from "@/components/portfolio/demos/RecallDemo";
import SaveDemo from "@/components/portfolio/demos/SaveDemo";

/** The component behind each demo id in lib/projectDemos.js. */
export const DEMOS = { colour: ColourDemo, claim: ClaimDemo, save: SaveDemo, recall: RecallDemo };

/**
 * A main project at the full width of the screen: its text on one side, something to try
 * on the other. Without a demo the other side shows its screenshots, or else its result.
 *
 * @param {{ project: object, index: number, onOpen: (active: { project: object, opener: HTMLElement }) => void }} props
 */
export default function ProjectPanel({ project, index, onOpen }) {
  const entry = demoFor(project);
  const caseStudy = caseStudyOf(project);
  const facts = entry ? backedFacts(entry.facts, project) : [];
  const origin = [originOf(project), project.link ? "" : "Proprietary, no public link"].filter(Boolean).join(" · ");
  const openLabel = caseStudy ? "Read the case study" : "See the details";
  const side = panelSide(project, entry);

  return (
    <article
      id={`panel-${index}`}
      className={`panel ground-${brightGround(index)} ${side ? "panel-split" : ""}`}
    >
      <div>
        <h3 className="panel-title">{project.name}</h3>
        {project.metric ? <p className="sticker">{project.metric}</p> : null}
        <p className="mt-5 font-mono text-sm">{origin}</p>
        {project.description ? <p className="mt-3 max-w-[36em]">{project.description}</p> : null}
        {facts.length > 0 ? (
          <ul className="facts">
            {facts.map(({ value, text }) => (
              <li key={text}>
                <b>{value}</b> <span>{text}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-4">
          <button
            type="button"
            data-needs-js
            aria-haspopup="dialog"
            aria-label={`${openLabel}: ${project.name}`}
            onClick={(e) => onOpen({ project, opener: e.currentTarget })}
            className="push push-solid"
          >
            {openLabel}
          </button>
          {project.link ? (
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${linkLabel(project.link)}: ${project.name}`}
              className="push"
            >
              {linkLabel(project.link)}
            </a>
          ) : null}
        </div>
      </div>
      {side ? (
        <div id={`try-${index}`} data-panel-side className="panel-side">
          {side}
        </div>
      ) : null}
    </article>
  );
}

function panelSide(project, entry) {
  const Demo = entry && DEMOS[entry.id];
  if (Demo) return <Demo />;

  const screenshots = project.screenshots ?? [];
  if (screenshots.length > 0) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {screenshots.slice(0, 4).map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            src={src}
            alt={`${project.name} screenshot ${i + 1}`}
            loading="lazy"
            className="aspect-[4/3] w-full border-4 border-border object-cover object-top"
          />
        ))}
      </div>
    );
  }

  const result = caseStudyOf(project)?.result;
  return result ? (
    <div className="demo-box ground-paper">
      <h4 className="demo-title">Result</h4>
      <p className="mt-4 max-w-[42em]">{result}</p>
    </div>
  ) : null;
}
